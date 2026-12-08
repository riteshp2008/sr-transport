from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.daily_log import DailyLog
from app.models.idempotency import IdempotencyKey
from app.models.truck import Truck
from app.models.truck_assignment import TruckAssignment
from app.models.user import User, UserRole
from app.schemas.daily_logs import DailyLogCreate, DailyLogResponse
from app.services.audit_service import AuditService
from app.services.trip_service import calculate_distance


router = APIRouter(prefix="/daily-logs", tags=["daily-logs"])


@router.get("", response_model=list[DailyLogResponse])
async def list_daily_logs(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> list[DailyLog]:
    query = select(DailyLog).where(DailyLog.company_id == user.company_id)
    if user.role == UserRole.EMPLOYEE:
        query = query.where(DailyLog.employee_id == user.id)
    return list(db.scalars(query.order_by(DailyLog.log_date.desc())))


@router.post("", response_model=DailyLogResponse, status_code=status.HTTP_201_CREATED)
async def create_daily_log(
    payload: DailyLogCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> DailyLog:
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

    duplicate = db.scalar(
        select(IdempotencyKey).where(
            IdempotencyKey.company_id == user.company_id,
            IdempotencyKey.operation == "daily_log",
            IdempotencyKey.key == payload.idempotency_key,
        )
    )
    if duplicate:
        existing = db.scalar(
            select(DailyLog).where(
                DailyLog.company_id == user.company_id,
                DailyLog.truck_id == payload.truck_id,
                DailyLog.log_date == payload.log_date,
            )
        )
        if existing:
            return existing

    try:
        distance = calculate_distance(payload.opening_odometer, payload.closing_odometer)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    daily_log = DailyLog(
        company_id=user.company_id,
        truck_id=payload.truck_id,
        employee_id=user.id,
        log_date=payload.log_date,
        opening_odometer=payload.opening_odometer,
        closing_odometer=payload.closing_odometer,
        total_distance=distance,
        activity_type=payload.activity_type,
        remarks=payload.remarks,
        breakdown_reason=payload.breakdown_reason,
    )
    idempotency = IdempotencyKey(
        company_id=user.company_id,
        operation="daily_log",
        key=payload.idempotency_key,
        response_status=201,
        response_body={"log_date": str(payload.log_date)},
    )
    db.add(daily_log)
    db.add(idempotency)
    db.flush()
    truck.current_odometer = payload.closing_odometer
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="daily_log",
        entity_id=daily_log.id,
        action="CREATE",
        new_values={
            "log_date": str(payload.log_date),
            "truck_id": str(payload.truck_id),
            "distance": str(distance),
        },
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Daily log already exists")
    db.refresh(daily_log)
    return daily_log
