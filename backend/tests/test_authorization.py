from uuid import uuid4

from app.models.user import AccountStatus, User, UserRole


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
