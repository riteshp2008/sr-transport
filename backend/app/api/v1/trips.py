from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import ensure_truck_assigned_to_employee, require_role
from app.models.idempotency import IdempotencyKey
from app.models.truck import Truck, TruckStatus
from app.models.truck_assignment import TruckAssignment
from app.models.trip import Trip, TripStatus
from app.models.trip_update import TripUpdate
from app.models.user import User, UserRole
from app.schemas.trips import (
    TripCompleteRequest,
    TripCreate,
    TripResponse,
    TripUpdateRequest,
)
from app.services.audit_service import AuditService
from app.services.trip_service import calculate_distance, validate_transition


router = APIRouter(prefix="/trips", tags=["trips"])


@router.get("", response_model=list[TripResponse])
async def list_trips(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> list[Trip]:
    query = select(Trip).where(Trip.company_id == user.company_id)
    if user.role == UserRole.EMPLOYEE:
        query = query.join(
            TruckAssignment,
            TruckAssignment.truck_id == Trip.truck_id,
        ).where(
            TruckAssignment.company_id == user.company_id,
            TruckAssignment.employee_id == user.id,
            TruckAssignment.is_active,
        )
    return list(db.scalars(query.order_by(Trip.start_datetime.desc())))


@router.post("", response_model=TripResponse, status_code=status.HTTP_201_CREATED)
async def create_trip(
    payload: TripCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> Trip:
    truck = db.scalar(
        select(Truck).where(Truck.company_id == user.company_id, Truck.id == payload.truck_id)
    )
    if truck is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    if user.role == UserRole.EMPLOYEE:
        assignment = db.scalar(
            select(TruckAssignment).where(
                TruckAssignment.company_id == user.company_id,
                TruckAssignment.truck_id == payload.truck_id,
                TruckAssignment.employee_id == user.id,
                TruckAssignment.is_active,
            )
        )
        if assignment is None:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Truck is not assigned")
    if payload.starting_odometer < truck.current_odometer:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Starting odometer cannot be less than truck odometer")

    trip = Trip(
        company_id=user.company_id,
        truck_id=payload.truck_id,
        created_by=user.id,
        starting_location=payload.starting_location,
        destination=payload.destination,
        start_datetime=datetime.now(timezone.utc),
        expected_arrival=payload.expected_arrival,
        starting_odometer=payload.starting_odometer,
        current_odometer=payload.starting_odometer,
        calculated_distance=0,
        status=TripStatus.PLANNED,
        remarks=payload.remarks,
        updated_at=datetime.now(timezone.utc),
    )
    db.add(trip)
    db.flush()
    truck.current_odometer = payload.starting_odometer
    truck.status = TruckStatus.IN_TRANSIT
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="trip",
        entity_id=trip.id,
        action="CREATE",
        new_values={"truck_id": str(payload.truck_id), "status": TripStatus.PLANNED.value},
    )
    db.commit()
    db.refresh(trip)
    return trip


@router.post("/{trip_id}/updates", response_model=TripResponse)
async def update_trip(
    trip_id: UUID,
    payload: TripUpdateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> Trip:
    trip = db.scalar(select(Trip).where(Trip.company_id == user.company_id, Trip.id == trip_id))
    if trip is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    ensure_truck_assigned_to_employee(db, user, trip.truck_id)
    if payload.current_odometer < trip.current_odometer:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Odometer cannot decrease")

    previous_status = trip.status
    try:
        validate_transition(previous_status, payload.new_status)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    duplicate = db.scalar(
        select(IdempotencyKey).where(
            IdempotencyKey.company_id == user.company_id,
            IdempotencyKey.operation == "trip_update",
            IdempotencyKey.key == payload.idempotency_key,
        )
    )
    if duplicate:
        existing = db.scalar(select(Trip).where(Trip.id == trip_id))
        if existing is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
        return existing

    trip.status = payload.new_status
    trip.current_odometer = payload.current_odometer
    trip.updated_at = datetime.now(timezone.utc)
    if payload.new_status == TripStatus.DELAYED:
        trip.delay_reason = payload.reason
    if payload.new_status == TripStatus.CANCELLED:
        trip.cancellation_reason = payload.reason
    trip_update = TripUpdate(
        company_id=user.company_id,
        trip_id=trip.id,
        updated_by=user.id,
        previous_status=previous_status,
        new_status=payload.new_status,
        current_odometer=payload.current_odometer,
        remarks=payload.remarks,
        reason=payload.reason,
        idempotency_key=payload.idempotency_key,
    )
    idempotency = IdempotencyKey(
        company_id=user.company_id,
        operation="trip_update",
        key=payload.idempotency_key,
        response_status=200,
        response_body={"trip_id": str(trip.id)},
    )
    db.add(trip_update)
    db.add(idempotency)
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="trip",
        entity_id=trip.id,
        action="STATUS_CHANGE",
        previous_values={"status": previous_status.value, "odometer": str(trip.current_odometer)},
        new_values={"status": payload.new_status.value, "odometer": str(payload.current_odometer)},
        reason=payload.reason,
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Duplicate trip update")
    db.refresh(trip)
    return trip


@router.post("/{trip_id}/complete", response_model=TripResponse)
async def complete_trip(
    trip_id: UUID,
    payload: TripCompleteRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> Trip:
    trip = db.scalar(select(Trip).where(Trip.company_id == user.company_id, Trip.id == trip_id))
    if trip is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    ensure_truck_assigned_to_employee(db, user, trip.truck_id)
    try:
        validate_transition(trip.status, TripStatus.COMPLETED)
        distance = calculate_distance(trip.starting_odometer, payload.ending_odometer)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    trip.status = TripStatus.COMPLETED
    trip.ending_odometer = payload.ending_odometer
    trip.current_odometer = payload.ending_odometer
    trip.calculated_distance = distance
    trip.actual_arrival = datetime.now(timezone.utc)
    trip.completed_at = datetime.now(timezone.utc)
    trip.updated_at = datetime.now(timezone.utc)
    trip.remarks = payload.remarks or trip.remarks
    truck = db.scalar(select(Truck).where(Truck.company_id == user.company_id, Truck.id == trip.truck_id))
    if truck:
        truck.current_odometer = payload.ending_odometer
        truck.status = TruckStatus.AVAILABLE
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="trip",
        entity_id=trip.id,
        action="COMPLETE",
        previous_values={"status": TripStatus.REACHED_DESTINATION.value},
        new_values={"status": TripStatus.COMPLETED.value, "distance": str(distance)},
    )
    db.commit()
    db.refresh(trip)
    return trip
