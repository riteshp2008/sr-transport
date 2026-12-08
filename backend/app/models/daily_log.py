import enum
import uuid
from datetime import date
from datetime import datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Numeric, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import TenantAwareBase


class DailyActivityType(str, enum.Enum):
    RUNNING = "RUNNING"
    IDLE = "IDLE"
    MAINTENANCE = "MAINTENANCE"
    BREAKDOWN = "BREAKDOWN"
    WAITING_FOR_DISPATCH = "WAITING_FOR_DISPATCH"
    OTHER = "OTHER"


class DailyLog(TenantAwareBase):
    __tablename__ = "daily_logs"
    __table_args__ = (
        UniqueConstraint("company_id", "truck_id", "log_date", name="uq_daily_log_truck_date"),
    )

    truck_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("trucks.id"), nullable=False)
    employee_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    log_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    opening_odometer: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    closing_odometer: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    total_distance: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    activity_type: Mapped[DailyActivityType] = mapped_column(
        Enum(DailyActivityType, name="daily_activity_type"),
        nullable=False,
    )
    remarks: Mapped[str | None] = mapped_column(String(2000), nullable=True)
    breakdown_reason: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    submission_timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
