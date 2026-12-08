export interface AssignedTruck {
  id: string;
  truck_name: string;
  registration_number: string;
  current_odometer: string;
  status: string;
  is_active: boolean;
}

export interface Trip {
  id: string;
  truck_id: string;
  starting_location: string;
  destination: string;
  status: string;
  starting_odometer: string;
  current_odometer: string;
  calculated_distance: string;
}
