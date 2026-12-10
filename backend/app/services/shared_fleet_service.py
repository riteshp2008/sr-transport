from collections.abc import Iterable
from datetime import date
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models.company import Company
from app.models.truck import Truck
from app.models.truck_assignment import TruckAssignment
from app.models.user import AccountStatus, User, UserRole
from app.services.audit_service import AuditService


class SharedFleetAssignmentService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def lock_company(self, company_id: UUID) -> None:
        locked_company_id = self.db.scalar(
            select(Company.id).where(Company.id == company_id).with_for_update()
        )
        if locked_company_id is None:
            raise ValueError("Company not found for shared fleet access")

    def assign_truck_to_active_employees(
        self,
        *,
        company_id: UUID,
        truck_id: UUID,
        assigned_by: UUID,
    ) -> None:
        self.lock_company(company_id)
        active_truck_id = self.db.scalar(
            select(Truck.id).where(
                Truck.company_id == company_id,
                Truck.id == truck_id,
                Truck.is_active,
            )
        )
        if active_truck_id is None:
            return

        employee_ids = list(
            self.db.scalars(
                select(User.id).where(
                    User.company_id == company_id,
                    User.role == UserRole.EMPLOYEE,
                    User.account_status == AccountStatus.ACTIVE,
                )
            )
        )
        self._ensure_assignments(
            company_id=company_id,
            truck_ids=[active_truck_id],
            employee_ids=employee_ids,
            assigned_by=assigned_by,
            start_date=date.today(),
        )

    def assign_all_trucks_to_employee(
        self,
        *,
        company_id: UUID,
        employee_id: UUID,
        assigned_by: UUID,
    ) -> None:
        self.lock_company(company_id)
        active_employee_id = self.db.scalar(
            select(User.id).where(
                User.company_id == company_id,
                User.id == employee_id,
                User.role == UserRole.EMPLOYEE,
                User.account_status == AccountStatus.ACTIVE,
            )
        )
        if active_employee_id is None:
            return

        truck_ids = list(
            self.db.scalars(select(Truck.id).where(Truck.company_id == company_id))
        )
        self._ensure_assignments(
            company_id=company_id,
            truck_ids=truck_ids,
            employee_ids=[active_employee_id],
            assigned_by=assigned_by,
            start_date=date.today(),
        )

    def _ensure_assignments(
        self,
        *,
        company_id: UUID,
        truck_ids: Iterable[UUID],
        employee_ids: Iterable[UUID],
        assigned_by: UUID,
        start_date: date,
    ) -> None:
        unique_truck_ids = list(dict.fromkeys(truck_ids))
        unique_employee_ids = list(dict.fromkeys(employee_ids))
        if not unique_truck_ids or not unique_employee_ids:
            return

        existing_assignments = list(
            self.db.scalars(
                select(TruckAssignment).where(
                    TruckAssignment.company_id == company_id,
                    TruckAssignment.truck_id.in_(unique_truck_ids),
                    TruckAssignment.employee_id.in_(unique_employee_ids),
                )
            )
        )
        active_pairs: set[tuple[UUID, UUID]] = set()
        same_day_assignments: dict[tuple[UUID, UUID], TruckAssignment] = {}
        for assignment in existing_assignments:
            pair = (assignment.truck_id, assignment.employee_id)
            if assignment.is_active:
                active_pairs.add(pair)
            elif assignment.start_date == start_date:
                same_day_assignments[pair] = assignment

        audit = AuditService(self.db)
        for truck_id in unique_truck_ids:
            for employee_id in unique_employee_ids:
                pair = (truck_id, employee_id)
                if pair in active_pairs:
                    continue

                assignment = same_day_assignments.get(pair)
                if assignment is not None:
                    previous_values = {
                        "is_active": assignment.is_active,
                        "end_date": (
                            assignment.end_date.isoformat() if assignment.end_date else None
                        ),
                    }
                    assignment.is_active = True
                    assignment.end_date = None
                    assignment.assigned_by = assigned_by
                    assignment_id = assignment.id
                    action = "REACTIVATE"
                else:
                    assignment_id = uuid4()
                    result = self.db.execute(
                        pg_insert(TruckAssignment)
                        .values(
                            id=assignment_id,
                            company_id=company_id,
                            truck_id=truck_id,
                            employee_id=employee_id,
                            assigned_by=assigned_by,
                            start_date=start_date,
                            end_date=None,
                            is_active=True,
                        )
                        .on_conflict_do_nothing(constraint="uq_truck_assignment")
                    )
                    if not result.rowcount:
                        continue
                    previous_values = None
                    action = "AUTO_ASSIGN"

                audit.record(
                    company_id=company_id,
                    actor_id=assigned_by,
                    entity_type="truck_assignment",
                    entity_id=assignment_id,
                    action=action,
                    previous_values=previous_values,
                    new_values={
                        "truck_id": str(truck_id),
                        "employee_id": str(employee_id),
                        "is_active": True,
                        "shared_fleet": True,
                    },
                    reason="Shared fleet access is provisioned automatically.",
                )

        self.db.flush()
