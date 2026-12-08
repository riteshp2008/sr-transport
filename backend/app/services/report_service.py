from datetime import date
from io import BytesIO
from uuid import UUID

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.daily_log import DailyLog
from app.models.trip import Trip
from app.models.truck import Truck
from app.models.user import User
from app.models.user import UserRole


class ReportService:
    def __init__(self, db: Session, company_id: UUID) -> None:
        self.db = db
        self.company_id = company_id

    def _style_sheet(self, sheet) -> None:
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        for cell in sheet[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="0B1F3A")
            cell.alignment = Alignment(horizontal="center")
        for column in range(1, sheet.max_column + 1):
            width = max(
                [len(str(sheet.cell(row=row, column=column).value or "")) for row in range(1, sheet.max_row + 1)]
                + [12]
            )
            sheet.column_dimensions[get_column_letter(column)].width = min(width + 2, 40)

    def generate(self, start_date: date, end_date: date) -> BytesIO:
        workbook = Workbook()
        workbook.remove(workbook.active)

        trucks = list(self.db.scalars(select(Truck).where(Truck.company_id == self.company_id)))
        employees = list(
            self.db.scalars(
                select(User).where(
                    User.company_id == self.company_id,
                    User.role == UserRole.EMPLOYEE,
                )
            )
        )
        trips = list(
            self.db.scalars(
                select(Trip).where(
                    Trip.company_id == self.company_id,
                    func.date(Trip.start_datetime) >= start_date,
                    func.date(Trip.start_datetime) <= end_date,
                )
            )
        )
        logs = list(
            self.db.scalars(
                select(DailyLog).where(
                    DailyLog.company_id == self.company_id,
                    DailyLog.log_date >= start_date,
                    DailyLog.log_date <= end_date,
                )
            )
        )

        summary = workbook.create_sheet("Executive Summary")
        summary.append(["FleetFlow Executive Summary"])
        summary.append(["Report period", f"{start_date.isoformat()} to {end_date.isoformat()}"])
        summary.append(["Generation date", date.today().isoformat()])
        summary.append(["Metric", "Value"])
        summary.append(["Total trucks", len(trucks)])
        summary.append(["Total employees", len(employees)])
        summary.append(["Total trips", len(trips)])
        summary.append(["Completed trips", sum(trip.status.value == "COMPLETED" for trip in trips)])
        summary.append(["Pending trips", sum(trip.status.value in {"PLANNED", "IN_TRANSIT", "DELAYED", "ON_HOLD"} for trip in trips)])
        summary.append(["Total kilometres", sum((trip.calculated_distance for trip in trips), start=0)])
        self._style_sheet(summary)

        truck_report = workbook.create_sheet("Truck-wise Report")
        truck_report.append(["Truck registration", "Trip count", "Total distance", "Completed trips", "Delayed trips"])
        for truck in trucks:
            truck_trips = [trip for trip in trips if trip.truck_id == truck.id]
            truck_report.append([
                truck.registration_number,
                len(truck_trips),
                sum((trip.calculated_distance for trip in truck_trips), start=0),
                sum(trip.status.value == "COMPLETED" for trip in truck_trips),
                sum(trip.status.value == "DELAYED" for trip in truck_trips),
            ])
        self._style_sheet(truck_report)

        trip_details = workbook.create_sheet("Trip Details")
        trip_details.append([
            "Trip ID", "Truck", "Employee", "Source", "Destination", "Start date",
            "End date", "Start KM", "End KM", "Distance", "Status",
        ])
        truck_by_id = {truck.id: truck for truck in trucks}
        employee_by_id = {employee.id: employee for employee in employees}
        for trip in trips:
            truck = truck_by_id.get(trip.truck_id)
            employee = employee_by_id.get(trip.created_by)
            trip_details.append([
                str(trip.id),
                truck.registration_number if truck else "",
                employee.full_name if employee else "",
                trip.starting_location,
                trip.destination,
                trip.start_datetime,
                trip.completed_at,
                trip.starting_odometer,
                trip.ending_odometer,
                trip.calculated_distance,
                trip.status.value,
            ])
        self._style_sheet(trip_details)

        daily_sheet = workbook.create_sheet("Daily Logs")
        daily_sheet.append([
            "Date", "Truck", "Employee", "Opening KM", "Closing KM",
            "Distance", "Activity", "Remarks",
        ])
        for log in logs:
            truck = truck_by_id.get(log.truck_id)
            employee = employee_by_id.get(log.employee_id)
            daily_sheet.append([
                log.log_date,
                truck.registration_number if truck else "",
                employee.full_name if employee else "",
                log.opening_odometer,
                log.closing_odometer,
                log.total_distance,
                log.activity_type.value,
                log.remarks,
            ])
        self._style_sheet(daily_sheet)

        employee_sheet = workbook.create_sheet("Employee Activity")
        employee_sheet.append(["Employee name", "Total submissions", "On-time submissions", "Late submissions", "Corrections"])
        for employee in employees:
            employee_logs = [log for log in logs if log.employee_id == employee.id]
            employee_sheet.append([employee.full_name, len(employee_logs), len(employee_logs), 0, 0])
        self._style_sheet(employee_sheet)

        missing_sheet = workbook.create_sheet("Missing Records")
        missing_sheet.append(["Truck", "Date", "Expected submission", "Record status"])
        expected_dates = []
        current = start_date
        while current <= end_date:
            expected_dates.append(current)
            current = date.fromordinal(current.toordinal() + 1)
        for truck in trucks:
            for report_date in expected_dates:
                found = any(
                    log.truck_id == truck.id and log.log_date == report_date
                    for log in logs
                )
                if not found:
                    missing_sheet.append([
                        truck.registration_number,
                        report_date,
                        "Daily log",
                        "Missing",
                    ])
        self._style_sheet(missing_sheet)

        for sheet in workbook.worksheets:
            sheet.sheet_view.showGridLines = False
            for row in sheet.iter_rows():
                for cell in row:
                    cell.alignment = Alignment(vertical="top", wrap_text=True)

        output = BytesIO()
        workbook.save(output)
        output.seek(0)
        return output
