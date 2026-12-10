export type TruckStatus =
  | "AVAILABLE"
  | "IN_TRANSIT"
  | "MAINTENANCE"
  | "IDLE";

export interface Truck {
  id: string;
  company_id: string;
  registration_number: string;
  truck_name: string;
  truck_type: string;
  capacity: string | null;
  model: string | null;
  current_odometer: string;
  status: TruckStatus;
  notes: string | null;
  is_active: boolean;
}

export interface TruckCreateInput {
  registration_number: string;
  truck_name: string;
  truck_type: string;
  capacity: string | null;
  model: string | null;
  current_odometer: string;
  status: TruckStatus;
  notes: string | null;
}

export interface Employee {
  id: string;
  company_id: string;
  auth_user_id: string;
  full_name: string;
  username: string;
  email: string | null;
  phone: string | null;
  role: "EMPLOYEE";
  account_status: "ACTIVE" | "INACTIVE";
  must_change_password: boolean;
}

export interface EmployeeCreateInput {
  full_name: string;
  email: string | null;
  phone: string | null;
  password: string;
}

export interface EmployeeUpdateInput {
  full_name: string;
  username: string;
  email: string | null;
  phone: string | null;
}

export interface RecordDeletionResult {
  outcome: "deleted" | "archived";
  message: string;
}

export interface DashboardSummary {
  total_trucks: number;
  active_trucks: number;
  trucks_in_transit: number;
  trucks_under_maintenance: number;
  total_employees: number;
  active_trips: number;
  completed_trips: number;
  delayed_trips: number;
  pending_trips: number;
  missing_daily_submissions: number;
}
