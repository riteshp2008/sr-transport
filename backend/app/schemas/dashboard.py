from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_trucks: int
    active_trucks: int
    trucks_in_transit: int
    trucks_under_maintenance: int
    total_employees: int
    active_trips: int
    completed_trips: int
    delayed_trips: int
    pending_trips: int
    missing_daily_submissions: int
