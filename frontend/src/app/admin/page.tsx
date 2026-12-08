"use client";

import { useQuery } from "@tanstack/react-query";
import { Truck, Users, Route, AlertTriangle, Gauge } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { DashboardSummary } from "@/types/admin";

export default function AdminDashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => apiFetch<DashboardSummary>("/dashboard/summary"),
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
        <p className="font-semibold">Dashboard unavailable</p>
        <p className="mt-1 text-sm">{error.message}</p>
      </div>
    );
  }

  if (!data) return null;

  const cards = [
    { label: "Total trucks", value: data.total_trucks, icon: Truck },
    { label: "Active trucks", value: data.active_trucks, icon: Gauge },
    { label: "Trucks in transit", value: data.trucks_in_transit, icon: Route },
    { label: "Under maintenance", value: data.trucks_under_maintenance, icon: AlertTriangle },
    { label: "Employees", value: data.total_employees, icon: Users },
    { label: "Active trips", value: data.active_trips, icon: Route },
    { label: "Delayed trips", value: data.delayed_trips, icon: AlertTriangle },
    { label: "Missing daily logs", value: data.missing_daily_submissions, icon: AlertTriangle },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Operations overview</h2>
        <p className="mt-1 text-sm text-slate-500">
          Live fleet and submission status
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <article
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4 text-3xl font-semibold">{value}</div>
          </article>
        ))}
      </div>
    </div>
  );
}
