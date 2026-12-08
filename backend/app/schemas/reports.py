from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field


class ReportExportRequest(BaseModel):
    report_type: str = Field(min_length=1, max_length=100)
    start_date: date
    end_date: date


class ExportLogResponse(BaseModel):
    id: UUID
    company_id: UUID
    requested_by: UUID
    report_type: str
    start_date: date
    end_date: date
    status: str
    file_path: str | None

    model_config = {"from_attributes": True}
