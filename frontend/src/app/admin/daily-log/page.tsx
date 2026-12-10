import { DailyLogForm } from "@/components/daily-log-form";

export const instant = false;

export default function AdminDailyLogPage() {
  return <DailyLogForm showHistory={false} />;
}
