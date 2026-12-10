"use client";

import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, Route, Truck } from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { AssignedTruck, Trip } from "@/types/employee";

export default function EmployeeHome() {
  const trucks = useQuery({
    queryKey: ["employee-trucks"],
    queryFn: () => apiFetch<AssignedTruck[]>("/trucks"),
  });
  const trips = useQuery({
    queryKey: ["employee-trips"],
    queryFn: () => apiFetch<Trip[]>("/trips"),
  });

  return (
    <div>
      <h2 className="text-xl font-semibold">Good day</h2>
      <p className="mt-1 text-sm text-slate-500">Complete today&apos;s fleet activity.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link
          href="/employee/trips"
          className="rounded-2xl bg-blue-600 p-4 text-white shadow-sm"
        >
          <Route className="h-5 w-5" />
          <span className="mt-6 block font-semibold">New Trip</span>
        </Link>
        <Link
          href="/employee/daily-log"
          className="rounded-2xl bg-[#0b1f3a] p-4 text-white shadow-sm"
        >
          <ClipboardCheck className="h-5 w-5" />
          <span className="mt-6 block font-semibold">Daily Log</span>
        </Link>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Company trucks</h3>
          <Link href="/employee/trucks" className="text-sm font-medium text-blue-700">
            View all
          </Link>
        </div>
        {trucks.isLoading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        ) : trucks.error ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {trucks.error.message}
          </p>
        ) : !trucks.data?.length ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <Truck className="mx-auto h-6 w-6 text-slate-400" />
            <p className="mt-2 text-sm text-slate-500">No active trucks available</p>
          </div>
        ) : (
          <div className="space-y-2">
            {trucks.data.slice(0, 3).map((truck) => (
              <article key={truck.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="font-medium">{truck.truck_name}</p>
                <p className="mt-1 text-sm text-slate-500">{truck.registration_number}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {trips.data?.length ? (
        <section className="mt-6">
          <h3 className="mb-3 font-semibold">Recent trips</h3>
          <div className="space-y-2">
            {trips.data.slice(0, 3).map((trip) => (
              <article key={trip.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="font-medium">{trip.starting_location} to {trip.destination}</p>
                <p className="mt-1 text-sm text-slate-500">{trip.status}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
