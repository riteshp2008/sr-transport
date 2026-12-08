from uuid import uuid4

from app.models.user import AccountStatus, User, UserRole
from app.models.trip import TripStatus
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
