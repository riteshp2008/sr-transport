import { redirect } from "next/navigation";

export default function EmployeeTripsRedirect() {
  redirect("/employee/daily-log");
}
