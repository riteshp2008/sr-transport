from decimal import Decimal
from unittest.mock import AsyncMock, Mock
from uuid import uuid4

import pytest

from app.api.v1 import employees as employees_api
from app.api.v1 import trucks as trucks_api
from app.models.truck import Truck, TruckStatus
from app.models.user import AccountStatus, User, UserRole
from app.services.record_deletion_service import RecordDeletionService


def _admin(company_id):
    return User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=company_id,
        full_name="Test Admin",
        username="admin",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
    )


def _truck(company_id):
    return Truck(
        id=uuid4(),
        company_id=company_id,
        registration_number="MH12AB1234",
        truck_name="Truck 1",
        truck_type="Transport",
        current_odometer=Decimal(100),
        status=TruckStatus.AVAILABLE,
        is_active=True,
    )


def _employee(company_id):
    return User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=company_id,
        full_name="Test Employee",
        username="employee",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
    )


def test_truck_history_check_includes_tenant_scoped_assignments() -> None:
    company_id = uuid4()
    truck_id = uuid4()
    db = Mock()
    db.scalar.side_effect = [False, False, True]

    has_history = RecordDeletionService(db).truck_has_history(company_id, truck_id)

    assert has_history is True
    queries = [call.args[0] for call in db.scalar.call_args_list]
    compiled = [query.compile() for query in queries]
    assert "truck_assignments" in str(compiled[2])
    assert all("company_id =" in str(query) for query in compiled)
    assert all(truck_id in query.params.values() for query in compiled)


def test_employee_history_check_includes_audit_and_notification_references() -> None:
    company_id = uuid4()
    employee_id = uuid4()
    db = Mock()
    db.scalar.return_value = False

    has_history = RecordDeletionService(db).employee_has_history(company_id, employee_id)

    assert has_history is False
    queries = [call.args[0].compile() for call in db.scalar.call_args_list]
    tables = "\n".join(str(query) for query in queries)
    assert len(queries) == 10
    assert "audit_logs" in tables
    assert "notifications" in tables
    assert "export_logs" in tables
    assert all("company_id =" in str(query) for query in queries)
    assert all(employee_id in query.params.values() for query in queries)


@pytest.mark.asyncio
async def test_truck_with_history_is_archived_and_audited(monkeypatch: pytest.MonkeyPatch) -> None:
    company_id = uuid4()
    admin = _admin(company_id)
    truck = _truck(company_id)
    db = Mock()
    db.scalar.return_value = truck
    audit_record = Mock()
    monkeypatch.setattr(RecordDeletionService, "truck_has_history", Mock(return_value=True))
    monkeypatch.setattr(trucks_api.AuditService, "record", audit_record)

    result = await trucks_api.delete_truck(truck.id, db, admin)

    assert result.outcome == "archived"
    assert truck.is_active is False
    assert truck.updated_by == admin.id
    lock_query = db.scalar.call_args.args[0].compile()
    assert admin.company_id in lock_query.params.values()
    assert truck.id in lock_query.params.values()
    assert "FOR UPDATE" in str(lock_query).upper()
    db.delete.assert_not_called()
    db.commit.assert_called_once()
    assert audit_record.call_args.kwargs["action"] == "ARCHIVE"


@pytest.mark.asyncio
async def test_truck_without_history_is_permanently_deleted(monkeypatch: pytest.MonkeyPatch) -> None:
    company_id = uuid4()
    admin = _admin(company_id)
    truck = _truck(company_id)
    db = Mock()
    db.scalar.return_value = truck
    audit_record = Mock()
    monkeypatch.setattr(RecordDeletionService, "truck_has_history", Mock(return_value=False))
    monkeypatch.setattr(trucks_api.AuditService, "record", audit_record)

    result = await trucks_api.delete_truck(truck.id, db, admin)

    assert result.outcome == "deleted"
    db.delete.assert_called_once_with(truck)
    db.commit.assert_called_once()
    assert audit_record.call_args.kwargs["action"] == "DELETE"


@pytest.mark.asyncio
async def test_employee_with_history_is_deactivated_without_deleting_auth(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    company_id = uuid4()
    admin = _admin(company_id)
    employee = _employee(company_id)
    db = Mock()
    db.scalar.return_value = employee
    supabase_request = AsyncMock()
    audit_record = Mock()
    monkeypatch.setattr(RecordDeletionService, "employee_has_history", Mock(return_value=True))
    monkeypatch.setattr(employees_api, "_supabase_admin_request", supabase_request)
    monkeypatch.setattr(employees_api.AuditService, "record", audit_record)

    result = await employees_api.delete_employee(employee.id, db, admin)

    assert result.outcome == "archived"
    assert employee.account_status == AccountStatus.INACTIVE
    db.delete.assert_not_called()
    db.commit.assert_called_once()
    supabase_request.assert_not_awaited()
    assert audit_record.call_args.kwargs["action"] == "ARCHIVE"


@pytest.mark.asyncio
async def test_employee_without_history_deletes_auth_and_database_profile(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    company_id = uuid4()
    admin = _admin(company_id)
    employee = _employee(company_id)
    db = Mock()
    db.scalar.return_value = employee
    supabase_request = AsyncMock(return_value={})
    audit_record = Mock()
    monkeypatch.setattr(RecordDeletionService, "employee_has_history", Mock(return_value=False))
    monkeypatch.setattr(employees_api, "_supabase_admin_request", supabase_request)
    monkeypatch.setattr(employees_api.AuditService, "record", audit_record)

    result = await employees_api.delete_employee(employee.id, db, admin)

    assert result.outcome == "deleted"
    lock_query = db.scalar.call_args.args[0].compile()
    assert admin.company_id in lock_query.params.values()
    assert employee.id in lock_query.params.values()
    assert "users.role =" in str(lock_query)
    assert "FOR UPDATE" in str(lock_query).upper()
    supabase_request.assert_awaited_once_with("DELETE", employee.auth_user_id, {})
    db.delete.assert_called_once_with(employee)
    db.commit.assert_called_once()
    assert audit_record.call_args.kwargs["action"] == "DELETE"
