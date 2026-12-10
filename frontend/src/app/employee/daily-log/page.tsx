import { DailyLogForm } from "@/components/daily-log-form";

export const instant = false;

export default function DailyLogPage() {
  return <DailyLogForm showHistory={false} />;
}
