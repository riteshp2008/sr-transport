"use client";

import { useQuery } from "@tanstack/react-query";
import { Truck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { AssignedTruck } from "@/types/employee";

export default function EmployeeTrucksClientPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["employee-trucks"],
    queryFn: () => apiFetch<AssignedTruck[]>("/trucks"),
  });

  return (
    <div>
      <h2 className="text-xl font-semibold">Company trucks</h2>
      {isLoading ? (
        <div className="mt-4 h-40 animate-pulse rounded-2xl bg-slate-200" />
      ) : error ? (
        <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error.message}
        </p>
      ) : !data?.length ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Truck className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500">No active trucks available</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {data.map((truck) => (
            <article key={truck.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{truck.truck_name}</p>
                  <p className="mt-1 text-sm text-slate-500">{truck.registration_number}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{truck.status}</span>
              </div>
              <p className="mt-4 text-sm text-slate-600">Odometer: {truck.current_odometer} km</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
