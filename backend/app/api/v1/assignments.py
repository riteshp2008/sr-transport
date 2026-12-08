from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.truck_assignment import TruckAssignment
from app.models.truck import Truck
from app.models.user import AccountStatus, User, UserRole
from app.schemas.assignments import AssignmentCreate, AssignmentResponse
from app.services.audit_service import AuditService


router = APIRouter(prefix="/assignments", tags=["assignments"])


@router.get("", response_model=list[AssignmentResponse])
async def list_assignments(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> list[TruckAssignment]:
    query = select(TruckAssignment).where(
        TruckAssignment.company_id == user.company_id,
        TruckAssignment.is_active,
    )
    if user.role == UserRole.EMPLOYEE:
        query = query.where(TruckAssignment.employee_id == user.id)
    return list(db.scalars(query.order_by(TruckAssignment.start_date.desc())))


@router.post("", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> TruckAssignment:
    truck = db.scalar(
        select(Truck).where(Truck.company_id == user.company_id, Truck.id == payload.truck_id)
    )
    employee = db.scalar(
        select(User).where(
            User.company_id == user.company_id,
            User.id == payload.employee_id,
            User.role == UserRole.EMPLOYEE,
            User.account_status == AccountStatus.ACTIVE,
        )
    )
    if truck is None or employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck or employee not found")

    db.execute(
        update(TruckAssignment)
        .where(
            TruckAssignment.company_id == user.company_id,
            TruckAssignment.truck_id == payload.truck_id,
            TruckAssignment.is_active,
        )
        .values(is_active=False)
    )
    assignment = TruckAssignment(
        company_id=user.company_id,
        truck_id=payload.truck_id,
        employee_id=payload.employee_id,
        assigned_by=user.id,
        start_date=payload.start_date,
        is_active=True,
    )
    db.add(assignment)
    db.flush()
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="truck_assignment",
        entity_id=assignment.id,
        action="CREATE",
        new_values={
            "truck_id": str(payload.truck_id),
            "employee_id": str(payload.employee_id),
        },
    )
    db.commit()
    db.refresh(assignment)
    return assignment
