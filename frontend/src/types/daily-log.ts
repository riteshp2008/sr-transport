export interface DailyLogHistoryItem {
  id: string;
  truck_id: string;
  employee_id: string;
  log_date: string;
  opening_odometer: string;
  closing_odometer: string;
  total_distance: string;
  activity_type: string;
  remarks: string | null;
  breakdown_reason: string | null;
  truck_registration_number: string;
  employee_name: string;
}
