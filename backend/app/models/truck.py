import enum
import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import Boolean, DateTime, Enum, Numeric, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import TenantAwareBase


class TruckStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    IN_TRANSIT = "IN_TRANSIT"
    MAINTENANCE = "MAINTENANCE"
    IDLE = "IDLE"


class Truck(TenantAwareBase):
    __tablename__ = "trucks"
    __table_args__ = (
        UniqueConstraint("company_id", "registration_number", name="uq_trucks_company_registration"),
    )

    registration_number: Mapped[str] = mapped_column(String(50), nullable=False)
    truck_name: Mapped[str] = mapped_column(String(200), nullable=False)
    truck_type: Mapped[str] = mapped_column(String(100), nullable=False)
    capacity: Mapped[str | None] = mapped_column(String(100), nullable=True)
    model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    current_odometer: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    status: Mapped[TruckStatus] = mapped_column(Enum(TruckStatus, name="truck_status"), nullable=False)
    notes: Mapped[str | None] = mapped_column(String(2000), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    updated_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
