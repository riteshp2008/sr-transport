
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.truck import Truck
from app.models.truck_assignment import TruckAssignment
from app.models.user import AccountStatus, User, UserRole
from app.schemas.assignments import AssignmentCreate, AssignmentResponse
from app.services.audit_service import AuditService
from app.services.shared_fleet_service import SharedFleetAssignmentService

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
    SharedFleetAssignmentService(db).lock_company(user.company_id)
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

    assignment = db.scalar(
        select(TruckAssignment).where(
            TruckAssignment.company_id == user.company_id,
            TruckAssignment.truck_id == payload.truck_id,
            TruckAssignment.employee_id == payload.employee_id,
            TruckAssignment.is_active,
        )
    )
    if assignment is not None:
        db.commit()
        return assignment

    assignment = db.scalar(
        select(TruckAssignment).where(
            TruckAssignment.company_id == user.company_id,
            TruckAssignment.truck_id == payload.truck_id,
            TruckAssignment.employee_id == payload.employee_id,
            TruckAssignment.start_date == payload.start_date,
        )
    )
    action = "REACTIVATE"
    if assignment is not None:
        previous_values = {
            "is_active": assignment.is_active,
            "end_date": assignment.end_date.isoformat() if assignment.end_date else None,
        }
        assignment.is_active = True
        assignment.end_date = None
        assignment.assigned_by = user.id
    else:
        assignment = TruckAssignment(
            company_id=user.company_id,
            truck_id=payload.truck_id,
            employee_id=payload.employee_id,
            assigned_by=user.id,
            start_date=payload.start_date,
            is_active=True,
        )
        db.add(assignment)
        action = "CREATE"
        previous_values = None
    db.flush()
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="truck_assignment",
        entity_id=assignment.id,
        action=action,
        previous_values=previous_values,
        new_values={
            "truck_id": str(payload.truck_id),
            "employee_id": str(payload.employee_id),
        },
    )
    db.commit()
    db.refresh(assignment)
    return assignment
