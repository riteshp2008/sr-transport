from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.company import Company
from app.models.daily_log import DailyLog
from app.models.idempotency import IdempotencyKey
from app.models.truck import Truck
from app.models.truck_assignment import TruckAssignment
from app.models.user import User, UserRole
from app.schemas.daily_logs import (
    DailyLogCreate,
    DailyLogHistoryResponse,
    DailyLogResponse,
)
from app.services.audit_service import AuditService
from app.services.trip_service import calculate_distance

router = APIRouter(prefix="/daily-logs", tags=["daily-logs"])


def _local_today(timezone_name: str) -> date:
    try:
        return datetime.now(ZoneInfo(timezone_name)).date()
    except ZoneInfoNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Company time zone is not configured correctly",
        ) from exc


def _recent_log_date_range(today: date) -> tuple[date, date]:
    return today - timedelta(days=6), today


@router.get("", response_model=list[DailyLogHistoryResponse])
async def list_daily_logs(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> list[DailyLogHistoryResponse]:
    company = db.get(Company, user.company_id)
    if company is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Company configuration was not found",
        )

    start_date, end_date = _recent_log_date_range(_local_today(company.timezone))
    query = (
        select(
            DailyLog,
            Truck.registration_number.label("truck_registration_number"),
            User.full_name.label("employee_name"),
        )
        .join(
            Truck,
            (Truck.id == DailyLog.truck_id) & (Truck.company_id == user.company_id),
        )
        .join(
            User,
            (User.id == DailyLog.employee_id) & (User.company_id == user.company_id),
        )
        .where(
            DailyLog.company_id == user.company_id,
            DailyLog.log_date >= start_date,
            DailyLog.log_date <= end_date,
        )
        .order_by(DailyLog.log_date.desc(), DailyLog.submission_timestamp.desc())
    )
    if user.role == UserRole.EMPLOYEE:
        query = query.where(
            DailyLog.truck_id.in_(
                select(TruckAssignment.truck_id).where(
                    TruckAssignment.company_id == user.company_id,
                    TruckAssignment.employee_id == user.id,
                    TruckAssignment.is_active,
                )
            )
        )

    return [
        DailyLogHistoryResponse(
            **DailyLogResponse.model_validate(log).model_dump(),
            truck_registration_number=truck_registration_number,
            employee_name=employee_name,
        )
        for log, truck_registration_number, employee_name in db.execute(query)
    ]


@router.post("", response_model=DailyLogResponse, status_code=status.HTTP_201_CREATED)
async def create_daily_log(
    payload: DailyLogCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN, UserRole.EMPLOYEE)),
) -> DailyLog:
    truck = db.scalar(
        select(Truck).where(Truck.company_id == user.company_id, Truck.id == payload.truck_id)
    )
    if truck is None or (user.role == UserRole.EMPLOYEE and not truck.is_active):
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
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Truck is not assigned"
            )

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
