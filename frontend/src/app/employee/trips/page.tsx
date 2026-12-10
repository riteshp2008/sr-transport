import { redirect } from "next/navigation";

export const instant = false;

export default function EmployeeTripsRedirect() {
  redirect("/employee/daily-log");
}
