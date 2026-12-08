"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Truck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Truck as TruckRecord } from "@/types/admin";

export default function TrucksPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["trucks"],
    queryFn: () => apiFetch<TruckRecord[]>("/trucks"),
  });

  const archive = useMutation({
    mutationFn: (truckId: string) =>
      apiFetch(`/trucks/${truckId}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: false }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trucks"] }),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
        <p className="font-semibold">Trucks unavailable</p>
        <p className="mt-1 text-sm">{error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Trucks</h2>
          <p className="mt-1 text-sm text-slate-500">Fleet inventory</p>
        </div>
      </div>

      {!data?.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Truck className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-medium">No trucks found</p>
          <p className="mt-1 text-sm text-slate-500">Create the first truck after signing in.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Truck</th>
                <th className="px-5 py-3">Registration</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Odometer</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.map((truck) => (
                <tr key={truck.id} className="border-t border-slate-100">
                  <td className="px-5 py-4 font-medium">{truck.truck_name}</td>
                  <td className="px-5 py-4">{truck.registration_number}</td>
                  <td className="px-5 py-4">{truck.status}</td>
                  <td className="px-5 py-4">{truck.current_odometer} km</td>
                  <td className="px-5 py-4 text-right">
                    {truck.is_active && (
                      <button
                        type="button"
                        onClick={() => archive.mutate(truck.id)}
                        disabled={archive.isPending}
                        className="text-sm font-medium text-red-600 hover:text-red-700"
                      >
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
