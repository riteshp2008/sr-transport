from uuid import UUID

from sqlalchemy import exists, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement

from app.models.audit import AuditLog
from app.models.daily_log import DailyLog
from app.models.export_log import ExportLog
from app.models.notification import Notification
from app.models.trip import Trip
from app.models.trip_update import TripUpdate
from app.models.truck_assignment import TruckAssignment
from app.models.user import User


class RecordDeletionService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def truck_has_history(self, company_id: UUID, truck_id: UUID) -> bool:
        return any(
            self._has_rows(*criteria)
            for criteria in (
                (DailyLog.company_id == company_id, DailyLog.truck_id == truck_id),
                (Trip.company_id == company_id, Trip.truck_id == truck_id),
                (TruckAssignment.company_id == company_id, TruckAssignment.truck_id == truck_id),
                (
                    AuditLog.company_id == company_id,
                    AuditLog.entity_type == "truck",
                    AuditLog.entity_id == truck_id,
                ),
            )
        )

    def employee_has_history(self, company_id: UUID, employee_id: UUID) -> bool:
        return any(
            self._has_rows(*criteria)
            for criteria in (
                (DailyLog.company_id == company_id, DailyLog.employee_id == employee_id),
                (Trip.company_id == company_id, Trip.created_by == employee_id),
                (TripUpdate.company_id == company_id, TripUpdate.updated_by == employee_id),
                (TruckAssignment.company_id == company_id, TruckAssignment.employee_id == employee_id),
                (TruckAssignment.company_id == company_id, TruckAssignment.assigned_by == employee_id),
                (User.company_id == company_id, User.created_by == employee_id),
                (Notification.company_id == company_id, Notification.recipient_id == employee_id),
                (ExportLog.company_id == company_id, ExportLog.requested_by == employee_id),
                (AuditLog.company_id == company_id, AuditLog.actor_id == employee_id),
                (
                    AuditLog.company_id == company_id,
                    AuditLog.entity_type == "employee",
                    AuditLog.entity_id == employee_id,
                ),
            )
        )

    def _has_rows(self, *criteria: ColumnElement[bool]) -> bool:
        return bool(self.db.scalar(select(exists().where(*criteria))))
