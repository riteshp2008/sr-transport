from datetime import date
from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

import pytest

from app.api.v1 import daily_logs
from app.models.company import Company
from app.models.daily_log import DailyActivityType, DailyLog
from app.models.user import AccountStatus, User, UserRole


def test_recent_daily_log_range_includes_today_and_previous_six_days() -> None:
    start_date, end_date = daily_logs._recent_log_date_range(date(2026, 12, 10))

    assert start_date == date(2026, 12, 4)
    assert end_date == date(2026, 12, 10)


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("role", "expected_assignment_filter"),
    [
        (UserRole.ADMIN, False),
        (UserRole.EMPLOYEE, True),
    ],
)
async def test_daily_log_history_is_shared_and_tenant_scoped(
    monkeypatch: pytest.MonkeyPatch,
    role: UserRole,
    expected_assignment_filter: bool,
) -> None:
    company_id = uuid4()
    user_id = uuid4()
    truck_id = uuid4()
    log = DailyLog(
        id=uuid4(),
        company_id=company_id,
        truck_id=truck_id,
        employee_id=uuid4(),
        log_date=date(2026, 12, 10),
        opening_odometer=Decimal("100"),
        closing_odometer=Decimal("175"),
        total_distance=Decimal("75"),
        activity_type=DailyActivityType.RUNNING,
    )
    user = User(
        id=user_id,
        auth_user_id=uuid4(),
        company_id=company_id,
        full_name="Test Employee",
        username="test-employee",
        role=role,
        account_status=AccountStatus.ACTIVE,
    )
    db = Mock()
    db.get.return_value = Company(id=company_id, timezone="Asia/Kolkata")
    db.execute.return_value = [(log, "MH12AB1234", "Another Employee")]
    monkeypatch.setattr(daily_logs, "_local_today", lambda _timezone: date(2026, 12, 10))

    history = await daily_logs.list_daily_logs(db, user)

    query = db.execute.call_args.args[0]
    compiled = query.compile()
    sql = str(compiled)
    parameters = list(compiled.params.values())
    assert "daily_logs.company_id =" in sql
    assert date(2026, 12, 4) in parameters
    assert date(2026, 12, 10) in parameters
    assert "daily_logs.employee_id =" not in sql
    assert ("truck_assignments.employee_id =" in sql) is expected_assignment_filter
    assert (user_id in parameters) is expected_assignment_filter
    assert len(history) == 1
    assert history[0].truck_registration_number == "MH12AB1234"
    assert history[0].employee_name == "Another Employee"
