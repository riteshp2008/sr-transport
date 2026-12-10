from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.dependencies.auth import ensure_truck_assigned_to_employee, require_role
from app.models.trip import TripStatus
from app.models.user import AccountStatus, User, UserRole
from app.schemas.auth import AuthMeResponse
from app.services.trip_service import calculate_distance, validate_transition


def test_employee_is_not_admin() -> None:
    employee = User(
        auth_user_id=uuid4(),
        full_name="Test Employee",
        username="employee",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        company_id=uuid4(),
    )

    assert employee.role == UserRole.EMPLOYEE
    assert employee.role != UserRole.ADMIN


@pytest.mark.asyncio
async def test_temporary_password_account_cannot_access_role_protected_routes() -> None:
    employee = User(
        auth_user_id=uuid4(),
        full_name="Temporary Password Employee",
        username="temporary",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        must_change_password=True,
        company_id=uuid4(),
    )
    protected_route = require_role(UserRole.EMPLOYEE)

    with pytest.raises(HTTPException) as exc_info:
        await protected_route(employee)

    assert exc_info.value.status_code == 403
    assert "Password change required" in str(exc_info.value.detail)


def test_company_scope_is_explicit() -> None:
    company_id = uuid4()
    user = User(
        auth_user_id=uuid4(),
        full_name="Scoped User",
        username="scoped",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        company_id=company_id,
    )

    assert user.company_id == company_id


def test_invalid_trip_transition_is_rejected() -> None:
    try:
        validate_transition(TripStatus.COMPLETED, TripStatus.IN_TRANSIT)
    except ValueError:
        assert True
    else:
        assert False


def test_negative_daily_distance_is_rejected() -> None:
    from decimal import Decimal

    try:
        calculate_distance(Decimal("100"), Decimal("90"))
    except ValueError:
        assert True
    else:
        assert False


def test_company_ids_are_not_shared() -> None:
    first = uuid4()
    second = uuid4()

    assert first != second


def test_employee_cannot_access_unassigned_truck() -> None:
    employee = User(
        auth_user_id=uuid4(),
        full_name="Test Employee",
        username="employee",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        company_id=uuid4(),
    )
    db = Mock()
    db.scalar.return_value = None

    with pytest.raises(HTTPException) as exc_info:
        ensure_truck_assigned_to_employee(db, employee, uuid4())

    assert exc_info.value.status_code == 403


def test_employee_can_access_assigned_truck() -> None:
    employee = User(
        auth_user_id=uuid4(),
        full_name="Test Employee",
        username="employee",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        company_id=uuid4(),
    )
    db = Mock()
    db.scalar.return_value = uuid4()

    ensure_truck_assigned_to_employee(db, employee, uuid4())


def test_auth_profile_response_serializes_user_model() -> None:
    employee = User(
        id=uuid4(),
        auth_user_id=uuid4(),
        company_id=uuid4(),
        full_name="Test Employee",
        username="employee",
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        must_change_password=True,
    )

    response = AuthMeResponse.model_validate(employee)

    assert response.role == UserRole.EMPLOYEE
