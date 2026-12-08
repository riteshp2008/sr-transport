from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.daily_log import DailyLog
from app.models.trip import Trip, TripStatus
from app.models.truck import Truck, TruckStatus
from app.models.user import User, UserRole
from app.schemas.dashboard import DashboardSummary


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
async def dashboard_summary(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> DashboardSummary:
    def count(model, **filters) -> int:
        query = select(func.count()).select_from(model).where(model.company_id == user.company_id)
        for column, value in filters.items():
            query = query.where(column == value)
        return db.scalar(query) or 0

    trip_query = select(func.count()).select_from(Trip).where(Trip.company_id == user.company_id)
    if start_date:
        trip_query = trip_query.where(func.date(Trip.start_datetime) >= start_date)
    if end_date:
        trip_query = trip_query.where(func.date(Trip.start_datetime) <= end_date)

    active_trips = db.scalar(trip_query.where(Trip.status.in_([
        TripStatus.PLANNED,
        TripStatus.IN_TRANSIT,
        TripStatus.DELAYED,
        TripStatus.ON_HOLD,
    ]))) or 0
    completed_trips = db.scalar(trip_query.where(Trip.status == TripStatus.COMPLETED)) or 0
    delayed_trips = db.scalar(trip_query.where(Trip.status == TripStatus.DELAYED)) or 0
    pending_trips = db.scalar(trip_query.where(Trip.status == TripStatus.PLANNED)) or 0

    today = end_date or date.today()
    reported_truck_count = db.scalar(
        select(func.count(func.distinct(DailyLog.truck_id))).where(
            DailyLog.company_id == user.company_id,
            DailyLog.log_date == today,
        )
    ) or 0
    active_truck_count = count(Truck, is_active=True)

    return DashboardSummary(
        total_trucks=count(Truck),
        active_trucks=active_truck_count,
        trucks_in_transit=count(Truck, status=TruckStatus.IN_TRANSIT),
        trucks_under_maintenance=count(Truck, status=TruckStatus.MAINTENANCE),
        total_employees=count(User, role=UserRole.EMPLOYEE),
        active_trips=active_trips,
        completed_trips=completed_trips,
        delayed_trips=delayed_trips,
        pending_trips=pending_trips,
        missing_daily_submissions=max(active_truck_count - reported_truck_count, 0),
    )
