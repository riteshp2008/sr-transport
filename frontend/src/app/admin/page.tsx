"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileBarChart,
  Plus,
  Route,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { DailyLogHistoryItem } from "@/types/daily-log";
import type { DashboardSummary } from "@/types/admin";

export default function AdminDashboard() {
  const summary = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => apiFetch<DashboardSummary>("/dashboard/summary"),
  });
  const logs = useQuery({
    queryKey: ["daily-logs"],
    queryFn: () => apiFetch<DailyLogHistoryItem[]>("/daily-logs"),
  });

  if (summary.isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading operations overview">
        <div className="h-28 animate-pulse rounded-3xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl bg-slate-200" />
          <div className="h-64 animate-pulse rounded-3xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (summary.error) {
    return (
      <section className="rounded-3xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-950">Overview unavailable</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{summary.error.message}</p>
        <button
          type="button"
          onClick={() => void summary.refetch()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#10243b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900"
        >
          Try again
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    );
  }

  const data = summary.data;
  if (!data) {
    return (
      <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        The dashboard returned no overview data. Refresh the page or contact support.
      </p>
    );
  }

  const activeFleetPercent = data.total_trucks
    ? Math.round((data.active_trucks / data.total_trucks) * 100)
    : 0;
  const reportedTrucks = Math.max(data.active_trucks - data.missing_daily_submissions, 0);
  const logCoveragePercent = data.active_trucks
    ? Math.round((reportedTrucks / data.active_trucks) * 100)
    : 0;

  const metrics = [
    {
      label: "Active fleet",
      value: String(data.active_trucks),
      detail: `${data.total_trucks} registered · ${activeFleetPercent}% active`,
      icon: Truck,
      href: "/admin/trucks",
      tone: "blue",
    },
    {
      label: "Open trips",
      value: String(data.active_trips),
      detail: `${data.pending_trips} planned and ready`,
      icon: Route,
      href: "/admin/reports",
      tone: "violet",
    },
    {
      label: "Delayed trips",
      value: String(data.delayed_trips),
      detail: data.delayed_trips ? "Review routes that need attention" : "No delayed routes",
      icon: Clock3,
      href: "/admin/reports",
      tone: data.delayed_trips ? "amber" : "green",
    },
    {
      label: "Daily logs missing",
      value: String(data.missing_daily_submissions),
      detail: "For today's active fleet",
      icon: ClipboardCheck,
      href: "/admin/daily-log",
      tone: data.missing_daily_submissions ? "rose" : "green",
    },
  ] as const;

  const attentionItems = [
    {
      title: "Delayed trips",
      count: data.delayed_trips,
      detail: "Check delayed journeys and update their status.",
      href: "/admin/reports",
      icon: Clock3,
    },
    {
      title: "Missing daily logs",
      count: data.missing_daily_submissions,
      detail: "Active trucks still need today's worksheet entry.",
      href: "/admin/daily-log",
      icon: ClipboardCheck,
    },
    {
      title: "Trucks under maintenance",
      count: data.trucks_under_maintenance,
      detail: "Review vehicles currently marked for maintenance.",
      href: "/admin/trucks",
      icon: Wrench,
    },
  ].filter((item) => item.count > 0);

  return (
    <div className="space-y-6 sm:space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-[#10243b] px-5 py-6 text-white shadow-xl shadow-slate-900/10 sm:px-7 sm:py-7">
        <div aria-hidden="true" className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 right-1/4 h-48 w-48 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Fleet control room
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Your operation, at a glance.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Fleet readiness, trip progress, and daily submissions — all in one clear view.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/trucks"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#10243b] transition hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add truck
            </Link>
            <Link
              href="/admin/daily-log"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Open daily log
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Operations metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, detail, icon: Icon, href, tone }) => (
          <Link
            key={label}
            href={href}
            className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-600">{label}</p>
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  tone === "blue"
                    ? "bg-blue-50 text-blue-700"
                    : tone === "violet"
                      ? "bg-violet-50 text-violet-700"
                      : tone === "amber"
                        ? "bg-amber-50 text-amber-700"
                        : tone === "rose"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <span className="text-4xl font-bold tracking-tight text-slate-950">{value}</span>
              <ArrowRight className="mb-1 h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-slate-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
          </Link>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Fleet readiness</p>
              <h3 className="mt-2 text-lg font-bold text-slate-950">Registered fleet status</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {data.total_trucks} {data.total_trucks === 1 ? "truck" : "trucks"}
            </span>
          </div>
          {data.total_trucks === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
              <p className="font-semibold text-slate-800">Start with your first truck</p>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Add a vehicle to begin tracking fleet status and daily logs.
              </p>
              <Link href="/admin/trucks" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-800">
                Add a truck <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-3xl font-bold tracking-tight text-slate-950">
                    {data.active_trucks}
                    <span className="ml-1 text-base font-semibold text-slate-400">/ {data.total_trucks}</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-500">trucks currently active</p>
                </div>
                <p className="text-sm font-bold text-blue-800">{activeFleetPercent}%</p>
              </div>
              <div
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label="Active fleet percentage"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={activeFleetPercent}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-700 to-cyan-500 transition-all"
                  style={{ width: `${activeFleetPercent}%` }}
                />
              </div>
              {data.active_trucks === 0 && (
                <p className="mt-3 text-sm text-amber-800">
                  No trucks are active yet. Review fleet status to start daily operations.
                </p>
              )}
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5">
                <div>
                  <p className="text-xl font-bold text-slate-900">{data.trucks_in_transit}</p>
                  <p className="mt-1 text-xs text-slate-500">In transit</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-900">{data.trucks_under_maintenance}</p>
                  <p className="mt-1 text-xs text-slate-500">Maintenance</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-900">{data.total_employees}</p>
                  <p className="mt-1 text-xs text-slate-500">Employees</p>
                </div>
              </div>
            </>
          )}
        </article>

        <article className="rounded-3xl bg-gradient-to-br from-blue-800 to-[#173c61] p-5 text-white shadow-lg shadow-blue-950/10 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-200">Today</p>
              <h3 className="mt-2 text-lg font-bold">Daily log coverage</h3>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-amber-300">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          {data.active_trucks === 0 ? (
            <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
              <p className="font-semibold">No active fleet to report on</p>
              <p className="mt-1 text-sm leading-6 text-blue-100/80">
                Activate a truck and daily log coverage will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-7 flex items-end justify-between">
                <p className="text-5xl font-bold tracking-tight">{logCoveragePercent}%</p>
                <p className="pb-1 text-sm text-blue-100">
                  {reportedTrucks} of {data.active_trucks} active trucks
                </p>
              </div>
              <div
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"
                role="progressbar"
                aria-label="Today's daily log coverage"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={logCoveragePercent}
              >
                <div
                  className="h-full rounded-full bg-amber-300 transition-all"
                  style={{ width: `${logCoveragePercent}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-blue-100">
                {data.missing_daily_submissions === 0
                  ? "Every active truck has a daily log for today."
                  : `${data.missing_daily_submissions} ${
                      data.missing_daily_submissions === 1 ? "truck is" : "trucks are"
                    } still missing today's log.`}
              </p>
            </>
          )}
          <Link
            href="/admin/daily-log"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-900 transition hover:bg-blue-50"
          >
            Review daily logs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Action queue</p>
              <h3 className="mt-2 text-lg font-bold text-slate-950">Needs your attention</h3>
            </div>
            {attentionItems.length > 0 && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                {attentionItems.length} {attentionItems.length === 1 ? "item" : "items"}
              </span>
            )}
          </div>
          {attentionItems.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-semibold text-emerald-950">You&apos;re all caught up</p>
                <p className="mt-0.5 text-sm text-emerald-800">
                  No delayed trips, missing logs, or maintenance vehicles to review.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {attentionItems.map(({ title, count, detail, href, icon: Icon }) => (
                <Link
                  key={title}
                  href={href}
                  className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-0"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-800">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      {title}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                        {count}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">{detail}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
        </article>

        <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Trip activity</p>
              <h3 className="mt-2 text-lg font-bold text-slate-950">Trip pipeline</h3>
            </div>
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-800 hover:text-blue-950"
            >
              Reports <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "Planned", value: data.pending_trips, tone: "bg-blue-50 text-blue-800" },
              { label: "Open", value: data.active_trips, tone: "bg-amber-50 text-amber-800" },
              { label: "Completed", value: data.completed_trips, tone: "bg-emerald-50 text-emerald-800" },
            ].map(({ label, value, tone }) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-3.5 sm:p-4">
                <span className={`inline-flex rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${tone}`}>
                  {label}
                </span>
                <p className="mt-3 text-2xl font-bold text-slate-950">{value}</p>
                <p className="mt-1 text-xs text-slate-500">{label} trips</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section
        aria-labelledby="seven-day-log-heading"
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
              Fleet worksheet
            </p>
            <h3 id="seven-day-log-heading" className="mt-2 text-lg font-bold text-slate-950">
              Daily logs · last 7 days
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Logs from today and the previous six days.
            </p>
          </div>
          <Link
            href="/admin/daily-log"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-800 hover:text-blue-950"
          >
            Open log entry <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {logs.isLoading ? (
          <div role="status" className="mt-4 h-20 animate-pulse rounded-2xl bg-slate-100" />
        ) : logs.error ? (
          <div role="alert" className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">
            <p>Daily logs unavailable: {logs.error.message}</p>
            <button
              type="button"
              onClick={() => void logs.refetch()}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : logs.data?.length ? (
          <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-100">
            {logs.data.map((log) => (
              <li key={log.id} className="p-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {log.truck_registration_number}
                      <span className="mx-2 text-slate-300">/</span>
                      {log.employee_name}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {new Date(`${log.log_date}T00:00:00`).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      <span className="mx-2">·</span>
                      {log.activity_type.replaceAll("_", " ").toLowerCase()}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      Odometer: {log.opening_odometer} km → {log.closing_odometer} km
                    </p>
                    {log.remarks && (
                      <p className="mt-1 text-sm text-slate-500">{log.remarks}</p>
                    )}
                  </div>
                  <p className="shrink-0 text-sm font-bold text-slate-700">
                    {log.total_distance} km
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            No daily logs have been submitted in the last seven days.
          </p>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Shortcuts</p>
            <h3 className="mt-2 text-lg font-bold text-slate-950">Keep work moving</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Link href="/admin/trucks" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-900">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add truck
            </Link>
            <Link href="/admin/employees" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-900">
              <Users className="h-4 w-4" aria-hidden="true" /> Add employee
            </Link>
            <Link href="/admin/reports" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-900">
              <FileBarChart className="h-4 w-4" aria-hidden="true" /> View reports
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
