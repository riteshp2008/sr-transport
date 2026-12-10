from datetime import date, timedelta
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

from sqlalchemy.dialects import postgresql

from app.models.audit import AuditLog
from app.models.truck_assignment import TruckAssignment
from app.services.shared_fleet_service import SharedFleetAssignmentService


def test_new_truck_is_assigned_to_every_active_company_employee() -> None:
    db = Mock()
    company_id = uuid4()
    truck_id = uuid4()
    employee_ids = [uuid4(), uuid4()]
    db.scalar.side_effect = [company_id, truck_id]
    db.scalars.side_effect = [employee_ids, []]
    db.execute.return_value = SimpleNamespace(rowcount=1)

    SharedFleetAssignmentService(db).assign_truck_to_active_employees(
        company_id=company_id,
        truck_id=truck_id,
        assigned_by=uuid4(),
    )

    employee_query = str(db.scalars.call_args_list[0].args[0].compile())
    assert "users.company_id =" in employee_query
    assert "users.role =" in employee_query
    assert "users.account_status =" in employee_query
    assert db.execute.call_count == len(employee_ids)
    assert {
        entry.args[0].new_values["employee_id"] for entry in db.add.call_args_list
    } == {str(employee_id) for employee_id in employee_ids}


def test_active_employee_receives_every_company_truck() -> None:
    db = Mock()
    company_id = uuid4()
    employee_id = uuid4()
    truck_ids = [uuid4(), uuid4()]
    db.scalar.side_effect = [company_id, employee_id]
    db.scalars.side_effect = [truck_ids, []]
    db.execute.return_value = SimpleNamespace(rowcount=1)

    SharedFleetAssignmentService(db).assign_all_trucks_to_employee(
        company_id=company_id,
        employee_id=employee_id,
        assigned_by=uuid4(),
    )

    truck_query = str(db.scalars.call_args_list[0].args[0].compile())
    assert "trucks.company_id =" in truck_query
    assert "trucks.is_active" not in truck_query
    assert db.execute.call_count == len(truck_ids)
    assert {
        entry.args[0].new_values["truck_id"] for entry in db.add.call_args_list
    } == {str(truck_id) for truck_id in truck_ids}


def test_assignment_creation_is_idempotent_and_audited() -> None:
    db = Mock()
    db.scalars.return_value = []
    db.execute.return_value = SimpleNamespace(rowcount=1)
    company_id = uuid4()
    truck_id = uuid4()
    employee_id = uuid4()
    actor_id = uuid4()

    SharedFleetAssignmentService(db)._ensure_assignments(
        company_id=company_id,
        truck_ids=[truck_id],
        employee_ids=[employee_id],
        assigned_by=actor_id,
        start_date=date(2026, 12, 10),
    )

    statement = db.execute.call_args.args[0]
    compiled = statement.compile(dialect=postgresql.dialect())
    assert "ON CONFLICT ON CONSTRAINT uq_truck_assignment DO NOTHING" in str(compiled)
    assert db.add.call_count == 1
    audit_entry = db.add.call_args.args[0]
    assert isinstance(audit_entry, AuditLog)
    assert audit_entry.action == "AUTO_ASSIGN"
    assert audit_entry.new_values["shared_fleet"] is True
    db.flush.assert_called_once()


def test_assignment_reactivation_preserves_audit_values() -> None:
    db = Mock()
    assignment = TruckAssignment(
        id=uuid4(),
        company_id=uuid4(),
        truck_id=uuid4(),
        employee_id=uuid4(),
        assigned_by=uuid4(),
        start_date=date(2026, 12, 10),
        end_date=date(2026, 12, 9),
        is_active=False,
    )
    db.scalars.return_value = [assignment]
    assigned_by = uuid4()

    SharedFleetAssignmentService(db)._ensure_assignments(
        company_id=assignment.company_id,
        truck_ids=[assignment.truck_id],
        employee_ids=[assignment.employee_id],
        assigned_by=assigned_by,
        start_date=assignment.start_date,
    )

    assert assignment.is_active is True
    assert assignment.end_date is None
    assert assignment.assigned_by == assigned_by
    audit_entry = db.add.call_args.args[0]
    assert audit_entry.action == "REACTIVATE"
    assert audit_entry.previous_values == {
        "is_active": False,
        "end_date": date(2026, 12, 9).isoformat(),
    }


def test_existing_active_assignment_is_not_duplicated() -> None:
    db = Mock()
    assignment = TruckAssignment(
        id=uuid4(),
        company_id=uuid4(),
        truck_id=uuid4(),
        employee_id=uuid4(),
        assigned_by=uuid4(),
        start_date=date.today() - timedelta(days=1),
        is_active=True,
    )
    db.scalars.return_value = [assignment]

    SharedFleetAssignmentService(db)._ensure_assignments(
        company_id=assignment.company_id,
        truck_ids=[assignment.truck_id],
        employee_ids=[assignment.employee_id],
        assigned_by=uuid4(),
        start_date=date.today(),
    )

    db.execute.assert_not_called()
    db.add.assert_not_called()
    db.flush.assert_called_once()
