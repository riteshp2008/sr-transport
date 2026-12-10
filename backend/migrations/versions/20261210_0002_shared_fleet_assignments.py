"""Backfill shared-fleet truck assignments.

Revision ID: 20261210_0002
Revises: 20261209_0001
"""

from datetime import date
from uuid import UUID, uuid4

import sqlalchemy as sa
from alembic import op

revision = "20261210_0002"
down_revision = "20261209_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    start_date = date.today()

    active_employees = bind.execute(
        sa.text(
            "SELECT company_id, id FROM users "
            "WHERE role = 'EMPLOYEE' AND account_status = 'ACTIVE' "
            "ORDER BY company_id, id"
        )
    ).all()
    trucks = bind.execute(
        sa.text("SELECT company_id, id FROM trucks ORDER BY company_id, id")
    ).all()
    admins = bind.execute(
        sa.text(
            "SELECT company_id, id FROM users "
            "WHERE role = 'ADMIN' ORDER BY company_id, created_at, id"
        )
    ).all()
    admin_by_company = {}
    for row in admins:
        admin_by_company.setdefault(row.company_id, row.id)

    active_pairs: set[tuple[UUID, UUID, UUID]] = set()
    same_day_assignments = {}
    for row in bind.execute(
        sa.text(
            "SELECT id, company_id, truck_id, employee_id, is_active, start_date, end_date "
            "FROM truck_assignments"
        )
    ).all():
        pair = (row.company_id, row.truck_id, row.employee_id)
        if row.is_active:
            active_pairs.add(pair)
        elif row.start_date == start_date:
            same_day_assignments[pair] = row

    trucks_by_company = {}
    for row in trucks:
        trucks_by_company.setdefault(row.company_id, []).append(row.id)

    assignment_table = sa.table(
        "truck_assignments",
        sa.column("id", sa.Uuid(as_uuid=True)),
        sa.column("company_id", sa.Uuid(as_uuid=True)),
        sa.column("truck_id", sa.Uuid(as_uuid=True)),
        sa.column("employee_id", sa.Uuid(as_uuid=True)),
        sa.column("assigned_by", sa.Uuid(as_uuid=True)),
        sa.column("start_date", sa.Date()),
        sa.column("end_date", sa.Date()),
        sa.column("is_active", sa.Boolean()),
    )
    audit_table = sa.table(
        "audit_logs",
        sa.column("id", sa.Uuid(as_uuid=True)),
        sa.column("company_id", sa.Uuid(as_uuid=True)),
        sa.column("actor_id", sa.Uuid(as_uuid=True)),
        sa.column("entity_type", sa.String()),
        sa.column("entity_id", sa.Uuid(as_uuid=True)),
        sa.column("action", sa.String()),
        sa.column("previous_values", sa.JSON()),
        sa.column("new_values", sa.JSON()),
        sa.column("reason", sa.String()),
    )
    assignments_to_insert = []
    assignments_to_reactivate = []
    audit_entries = []

    for employee in active_employees:
        company_id = employee.company_id
        truck_ids = trucks_by_company.get(company_id, [])
        if not truck_ids:
            continue
        actor_id = admin_by_company.get(company_id)
        if actor_id is None:
            raise RuntimeError(
                f"Cannot backfill shared fleet access for company {company_id}: no admin exists"
            )

        for truck_id in truck_ids:
            pair = (company_id, truck_id, employee.id)
            if pair in active_pairs:
                continue

            existing = same_day_assignments.get(pair)
            if existing is None:
                assignment_id = uuid4()
                assignments_to_insert.append(
                    {
                        "id": assignment_id,
                        "company_id": company_id,
                        "truck_id": truck_id,
                        "employee_id": employee.id,
                        "assigned_by": actor_id,
                        "start_date": start_date,
                        "end_date": None,
                        "is_active": True,
                    }
                )
                action = "AUTO_ASSIGN"
                previous_values = None
            else:
                assignment_id = existing.id
                assignments_to_reactivate.append(
                    {"id": assignment_id, "assigned_by": actor_id}
                )
                action = "REACTIVATE"
                previous_values = {
                    "is_active": existing.is_active,
                    "end_date": existing.end_date.isoformat() if existing.end_date else None,
                }

            audit_entries.append(
                {
                    "id": uuid4(),
                    "company_id": company_id,
                    "actor_id": actor_id,
                    "entity_type": "truck_assignment",
                    "entity_id": assignment_id,
                    "action": action,
                    "previous_values": previous_values,
                    "new_values": {
                        "truck_id": str(truck_id),
                        "employee_id": str(employee.id),
                        "is_active": True,
                        "shared_fleet": True,
                    },
                    "reason": "Shared fleet access backfilled by migration.",
                }
            )
            active_pairs.add(pair)

    if assignments_to_insert:
        bind.execute(assignment_table.insert(), assignments_to_insert)

    for assignment in assignments_to_reactivate:
        bind.execute(
            assignment_table.update()
            .where(assignment_table.c.id == assignment["id"])
            .values(
                assigned_by=assignment["assigned_by"],
                end_date=None,
                is_active=True,
            )
        )

    if audit_entries:
        bind.execute(audit_table.insert(), audit_entries)


def downgrade() -> None:
    """Keep assignment and audit history when rolling back the application."""
