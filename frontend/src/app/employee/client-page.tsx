"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ClipboardCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { DailyLogHistoryItem } from "@/types/daily-log";
import type { AssignedTruck } from "@/types/employee";

export default function EmployeeHomeClient() {
  const trucks = useQuery({
    queryKey: ["employee-trucks"],
    queryFn: () => apiFetch<AssignedTruck[]>("/trucks"),
  });
  const logs = useQuery({
    queryKey: ["daily-logs"],
    queryFn: () => apiFetch<DailyLogHistoryItem[]>("/daily-logs"),
  });

  const activeTrucks = trucks.data?.filter((truck) => truck.is_active) ?? [];
  const recentLogs = logs.data ?? [];

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#10243b] via-[#173b5e] to-[#205577] px-5 py-6 text-white shadow-xl shadow-blue-950/10 sm:px-7 sm:py-8">
        <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 left-1/3 h-48 w-48 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Employee workspace
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Your workday, organized.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
              Record today&apos;s truck readings or review your company&apos;s latest daily logs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/employee/daily-log"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#10243b] transition hover:bg-amber-300"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Fill daily log
            </Link>
            <Link
              href="/employee/trucks"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Truck className="h-4 w-4" aria-hidden="true" />
              View company trucks
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Your workspace summary" className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/employee/trucks"
          className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-800">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-2xl font-bold text-slate-950">
              {trucks.isLoading ? "—" : trucks.error ? "!" : activeTrucks.length}
            </span>
            <span className="mt-0.5 block text-xs font-medium text-slate-500">Active company trucks</span>
          </span>
        </Link>
        <Link
          href="/employee/daily-log"
          className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-800">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-2xl font-bold text-slate-950">
              {logs.isLoading ? "—" : logs.error ? "!" : logs.data?.length ?? 0}
            </span>
            <span className="mt-0.5 block text-xs font-medium text-slate-500">Logs from the last 7 days</span>
          </span>
        </Link>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Recent activity</p>
              <h3 className="mt-2 text-lg font-bold text-slate-950">Daily logs · last 7 days</h3>
            </div>
            <Link href="/employee/daily-log" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-800 hover:text-blue-950">
              Record today&apos;s log <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {logs.isLoading ? (
            <div className="mt-5 space-y-3" aria-label="Loading daily logs">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : logs.error ? (
            <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <p>Daily logs could not be loaded: {logs.error.message}</p>
              <button
                type="button"
                onClick={() => void logs.refetch()}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          ) : recentLogs.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
              <p className="font-semibold text-slate-800">No recent logs yet</p>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Daily-log entries from today and the previous six days will appear here.
              </p>
              <Link href="/employee/daily-log" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-800">
                Submit a daily log <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <article key={log.id} className="flex items-center gap-3 py-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                    <Truck className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {log.truck_registration_number}
                      <span className="mx-1.5 font-normal text-slate-300">·</span>
                      <span className="font-medium text-slate-600">{log.employee_name}</span>
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {new Date(`${log.log_date}T00:00:00`).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                      <span className="mx-1.5">·</span>
                      {log.activity_type.replaceAll("_", " ").toLowerCase()}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Odometer {log.opening_odometer}–{log.closing_odometer} km
                    </p>
                  </div>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-bold text-slate-800">{log.total_distance} km</span>
                    <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      distance
                    </span>
                  </span>
                </article>
              ))}
            </div>
          )}
        </article>

        <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Shared fleet</p>
              <h3 className="mt-2 text-lg font-bold text-slate-950">Company trucks</h3>
            </div>
            <Link href="/employee/trucks" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-800 hover:text-blue-950">
              View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {trucks.isLoading ? (
            <div className="mt-5 h-32 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading trucks" />
          ) : trucks.error ? (
            <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <p>Trucks could not be loaded: {trucks.error.message}</p>
              <button
                type="button"
                onClick={() => void trucks.refetch()}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          ) : activeTrucks.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              No active company trucks are available yet. Contact your administrator.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {activeTrucks.slice(0, 4).map((truck) => (
                <div key={truck.id} className="flex items-center gap-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-800">
                    <Truck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{truck.truck_name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{truck.registration_number}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                    Active
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

    </div>
  );
}
