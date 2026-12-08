from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.trucks import router as trucks_router
from app.api.v1.employees import router as employees_router
from app.api.v1.assignments import router as assignments_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.trips import router as trips_router
from app.api.v1.daily_logs import router as daily_logs_router
from app.api.v1.reports import router as reports_router
from app.api.v1.audit import router as audit_router
from app.api.v1.notifications import router as notifications_router


api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(trucks_router)
api_router.include_router(employees_router)
api_router.include_router(assignments_router)
api_router.include_router(dashboard_router)
api_router.include_router(trips_router)
api_router.include_router(daily_logs_router)
api_router.include_router(reports_router)
api_router.include_router(audit_router)
api_router.include_router(notifications_router)


@api_router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
