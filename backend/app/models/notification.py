import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import TenantAwareBase


class NotificationType(str, enum.Enum):
    MISSING_DAILY_LOG = "MISSING_DAILY_LOG"
    DELAYED_TRIP = "DELAYED_TRIP"
    BREAKDOWN = "BREAKDOWN"
    NEW_SUBMISSION = "NEW_SUBMISSION"
    SYNC_FAILED = "SYNC_FAILED"


class Notification(TenantAwareBase):
    __tablename__ = "notifications"

    recipient_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    notification_type: Mapped[NotificationType] = mapped_column(
        Enum(NotificationType, name="notification_type"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(String(2000), nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
