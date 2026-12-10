from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import ensure_truck_assigned_to_employee, require_role
from app.models.truck import Truck
from app.models.truck_assignment import TruckAssignment
from app.models.user import User, UserRole
from app.schemas.deletion import RecordDeletionResponse
from app.schemas.trucks import TruckCreate, TruckPatch, TruckResponse
from app.services.audit_service import AuditService
from app.services.record_deletion_service import RecordDeletionService
from app.services.shared_fleet_service import SharedFleetAssignmentService

router = APIRouter(prefix="/trucks", tags=["trucks"])


@router.get("", response_model=list[TruckResponse])
async def list_trucks(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> list[Truck]:
    query = select(Truck).where(Truck.company_id == user.company_id)
    if user.role == UserRole.EMPLOYEE:
        query = query.where(
            Truck.is_active,
            Truck.id.in_(
                select(TruckAssignment.truck_id).where(
                    TruckAssignment.company_id == user.company_id,
                    TruckAssignment.employee_id == user.id,
                    TruckAssignment.is_active,
                )
            ),
        )
    return list(db.scalars(query.order_by(Truck.truck_name)))


@router.post("", response_model=TruckResponse, status_code=status.HTTP_201_CREATED)
async def create_truck(
    payload: TruckCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> Truck:
    truck = Truck(company_id=user.company_id, **payload.model_dump())
    db.add(truck)
    try:
        db.flush()
        SharedFleetAssignmentService(db).assign_truck_to_active_employees(
            company_id=user.company_id,
            truck_id=truck.id,
            assigned_by=user.id,
        )
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Truck creation conflicts with existing fleet data",
        )
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="truck",
        entity_id=truck.id,
        action="CREATE",
        new_values=payload.model_dump(mode="json"),
    )
    db.commit()
    db.refresh(truck)
    return truck


@router.get("/{truck_id}", response_model=TruckResponse)
async def get_truck(
    truck_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> Truck:
    query = select(Truck).where(Truck.company_id == user.company_id, Truck.id == truck_id)
    if user.role == UserRole.EMPLOYEE:
        query = query.where(Truck.is_active)
    truck = db.scalar(query)
    if truck is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    ensure_truck_assigned_to_employee(db, user, truck.id)
    return truck


@router.patch("/{truck_id}", response_model=TruckResponse)
async def patch_truck(
    truck_id: UUID,
    payload: TruckPatch,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> Truck:
    truck = db.scalar(select(Truck).where(Truck.company_id == user.company_id, Truck.id == truck_id))
    if truck is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    previous = {
        column: getattr(truck, column)
        for column in payload.model_fields_set
    }
    for column, value in payload.model_dump(exclude_unset=True).items():
        setattr(truck, column, value)
    truck.updated_by = user.id
    try:
        db.flush()
        if truck.is_active:
            SharedFleetAssignmentService(db).assign_truck_to_active_employees(
                company_id=user.company_id,
                truck_id=truck.id,
                assigned_by=user.id,
            )
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Truck update conflicts with existing data")
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="truck",
        entity_id=truck.id,
        action="UPDATE",
        previous_values={key: str(value) for key, value in previous.items()},
        new_values=payload.model_dump(exclude_unset=True, mode="json"),
    )
    db.commit()
    db.refresh(truck)
    return truck


@router.delete("/{truck_id}", response_model=RecordDeletionResponse)
async def delete_truck(
    truck_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> RecordDeletionResponse:
    truck = db.scalar(
        select(Truck)
        .where(Truck.company_id == user.company_id, Truck.id == truck_id)
        .with_for_update()
    )
    if truck is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")

    previous_values = {
        "registration_number": truck.registration_number,
        "truck_name": truck.truck_name,
        "is_active": truck.is_active,
    }
    if RecordDeletionService(db).truck_has_history(user.company_id, truck.id):
        was_active = truck.is_active
        truck.is_active = False
        truck.updated_by = user.id
        AuditService(db).record(
            company_id=user.company_id,
            actor_id=user.id,
            entity_type="truck",
            entity_id=truck.id,
            action="ARCHIVE" if was_active else "DELETE_BLOCKED",
            previous_values=previous_values,
            new_values={"is_active": False},
            reason="Linked logs, trips, assignments, or audit history require retaining this truck.",
        )
        db.commit()
        return RecordDeletionResponse(
            outcome="archived",
            message="Truck archived because it has linked history. Existing records were retained.",
        )

    db.delete(truck)
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="truck",
        entity_id=truck.id,
        action="DELETE",
        previous_values=previous_values,
        new_values={"deleted": True},
        reason="Permanently deleted because no linked history exists.",
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        truck = db.scalar(
            select(Truck)
            .where(Truck.company_id == user.company_id, Truck.id == truck_id)
            .with_for_update()
        )
        if truck is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
        previous_values = {
            "registration_number": truck.registration_number,
            "truck_name": truck.truck_name,
            "is_active": truck.is_active,
        }
        truck.is_active = False
        truck.updated_by = user.id
        AuditService(db).record(
            company_id=user.company_id,
            actor_id=user.id,
            entity_type="truck",
            entity_id=truck.id,
            action="ARCHIVE" if previous_values["is_active"] else "DELETE_BLOCKED",
            previous_values=previous_values,
            new_values={"is_active": False},
            reason="A linked record prevented permanent deletion; the truck was retained.",
        )
        db.commit()
        return RecordDeletionResponse(
            outcome="archived",
            message="Truck archived because a linked record requires retaining it.",
        )

    return RecordDeletionResponse(
        outcome="deleted",
        message="Truck permanently deleted because it had no linked history.",
    )
