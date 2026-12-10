from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock
from uuid import uuid4

import pytest
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import ValidationError

from app.api.v1 import auth as auth_api
from app.api.v1 import employees as employees_api
from app.models.user import AccountStatus, User, UserRole
from app.schemas.auth import ChangePasswordRequest
from app.schemas.employees import EmployeeCreate, EmployeePasswordReset


def test_employee_create_accepts_email_login_and_temporary_password() -> None:
    employee = EmployeeCreate(
        full_name="Test Employee",
        email="employee@example.com",
        password="a-secure-temp-password",
    )

    assert employee.email == "employee@example.com"
    assert employee.phone is None


def test_employee_create_normalizes_indian_phone_login() -> None:
    employee = EmployeeCreate(
        full_name="Test Employee",
        phone="98765 43210",
        password="a-secure-temp-password",
    )

    assert employee.phone == "+919876543210"
    assert employee.email is None


@pytest.mark.parametrize(
    ("email", "phone"),
    [
        (None, None),
        ("employee@example.com", "+919876543210"),
    ],
)
def test_employee_create_requires_exactly_one_login_identifier(
    email: str | None,
    phone: str | None,
) -> None:
    with pytest.raises(ValidationError, match="Provide either an email address or a phone number"):
        EmployeeCreate(
            full_name="Test Employee",
            email=email,
            phone=phone,
            password="a-secure-temp-password",
        )


def test_employee_create_rejects_invalid_phone_number() -> None:
    with pytest.raises(ValidationError, match="international number with country code"):
        EmployeeCreate(
            full_name="Test Employee",
            phone="12345",
            password="a-secure-temp-password",
        )


def test_employee_password_reset_requires_twelve_characters() -> None:
    with pytest.raises(ValidationError):
        EmployeePasswordReset(new_password="short")


@pytest.mark.asyncio
async def test_employee_creation_never_puts_password_in_audit_record(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    company_id = uuid4()
    admin = User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=company_id,
        full_name="Test Admin",
        username="admin",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
    )
    auth_user_id = uuid4()
    supabase_request = AsyncMock(return_value={"id": str(auth_user_id)})
    audit_record = Mock()
    assignment_provisioning = Mock()
    monkeypatch.setattr(employees_api, "_supabase_admin_request", supabase_request)
    monkeypatch.setattr(employees_api.AuditService, "record", audit_record)
    monkeypatch.setattr(
        employees_api.SharedFleetAssignmentService,
        "assign_all_trucks_to_employee",
        assignment_provisioning,
    )
    db = Mock()
    db.flush.side_effect = lambda: setattr(db.add.call_args.args[0], "id", uuid4())

    employee = await employees_api.create_employee(
        EmployeeCreate(
            full_name="Test Employee",
            phone="9876543210",
            password="a-secure-temp-password",
        ),
        db,
        admin,
    )

    assert employee.auth_user_id == auth_user_id
    assert employee.phone == "+919876543210"
    assert employee.must_change_password is True
    request_payload = supabase_request.await_args.args[2]
    assert request_payload["phone"] == "+919876543210"
    assert request_payload["phone_confirm"] is True
    assert request_payload["password"] == "a-secure-temp-password"
    assert "password" not in audit_record.call_args.kwargs["new_values"]
    assignment_provisioning.assert_called_once_with(
        company_id=company_id,
        employee_id=employee.id,
        assigned_by=admin.id,
    )


@pytest.mark.asyncio
async def test_admin_employee_password_reset_requires_change_at_next_login(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    employee = User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=uuid4(),
        full_name="Test Employee",
        username="employee",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        must_change_password=False,
    )
    admin = User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=employee.company_id,
        full_name="Test Admin",
        username="admin",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
    )
    db = Mock()
    db.scalar.return_value = employee
    supabase_request = AsyncMock(return_value={})
    audit_record = Mock()
    monkeypatch.setattr(employees_api, "_supabase_admin_request", supabase_request)
    monkeypatch.setattr(employees_api.AuditService, "record", audit_record)

    result = await employees_api.reset_employee_password(
        employee.id,
        EmployeePasswordReset(new_password="another-secure-password"),
        db,
        admin,
    )

    assert result is None
    assert employee.must_change_password is True
    supabase_request.assert_awaited_once_with(
        "PUT",
        employee.auth_user_id,
        {"password": "another-secure-password"},
    )
    assert audit_record.call_args.kwargs["new_values"] == {"must_change_password": True}


@pytest.mark.asyncio
async def test_user_password_change_audits_without_password(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=uuid4(),
        full_name="Test Admin",
        username="admin",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        must_change_password=True,
    )
    db = Mock()
    audit_record = Mock()
    client = AsyncMock()
    client.__aenter__.return_value = client
    client.__aexit__.return_value = None
    client.put.return_value = SimpleNamespace(status_code=204)
    monkeypatch.setattr(
        auth_api,
        "settings",
        SimpleNamespace(
            supabase_url="https://fleetflow.supabase.co",
            supabase_anon_key="test-anon-key",
        ),
    )
    monkeypatch.setattr(auth_api.httpx, "AsyncClient", lambda timeout: client)
    monkeypatch.setattr(auth_api.AuditService, "record", audit_record)

    await auth_api.change_password(
        ChangePasswordRequest(new_password="another-secure-password"),
        HTTPAuthorizationCredentials(scheme="Bearer", credentials="test-access-token"),
        user,
        db,
    )

    assert user.must_change_password is False
    assert audit_record.call_args.kwargs["action"] == "PASSWORD_CHANGE"
    assert "new_password" not in audit_record.call_args.kwargs["new_values"]
    db.commit.assert_called_once()
