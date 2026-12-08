import enum
import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import TenantAwareBase


class TripStatus(str, enum.Enum):
    PLANNED = "PLANNED"
    IN_TRANSIT = "IN_TRANSIT"
    REACHED_DESTINATION = "REACHED_DESTINATION"
    COMPLETED = "COMPLETED"
    DELAYED = "DELAYED"
    ON_HOLD = "ON_HOLD"
    CANCELLED = "CANCELLED"


class Trip(TenantAwareBase):
    __tablename__ = "trips"

    truck_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("trucks.id"), nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    starting_location: Mapped[str] = mapped_column(String(300), nullable=False)
    destination: Mapped[str] = mapped_column(String(300), nullable=False)
    start_datetime: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    expected_arrival: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_arrival: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    starting_odometer: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    current_odometer: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    ending_odometer: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    calculated_distance: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    status: Mapped[TripStatus] = mapped_column(Enum(TripStatus, name="trip_status"), nullable=False)
    delay_reason: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    cancellation_reason: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    remarks: Mapped[str | None] = mapped_column(String(2000), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
