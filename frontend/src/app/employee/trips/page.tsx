"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import { enqueueMutation } from "@/lib/offlineQueue";
import type { AssignedTruck, Trip } from "@/types/employee";

export default function EmployeeTripsPage() {
  const queryClient = useQueryClient();
  const [truckId, setTruckId] = useState("");
  const [startingLocation, setStartingLocation] = useState("");
  const [destination, setDestination] = useState("");
  const [odometer, setOdometer] = useState("");

  const trucks = useQuery({
    queryKey: ["employee-trucks"],
    queryFn: () => apiFetch<AssignedTruck[]>("/trucks"),
  });
  const trips = useQuery({
    queryKey: ["employee-trips"],
    queryFn: () => apiFetch<Trip[]>("/trips"),
  });
  const createTrip = useMutation({
    mutationFn: async () => {
      const body = JSON.stringify({
          truck_id: truckId,
          starting_location: startingLocation,
          destination,
          starting_odometer: odometer,
      });
      try {
        return await apiFetch<Trip>("/trips", {
          method: "POST",
          body,
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 0) {
          await enqueueMutation({
            id: crypto.randomUUID(),
            path: "/trips",
            method: "POST",
            body,
          });
          return { offline: true } as Trip & { offline: true };
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-trips"] });
      setStartingLocation("");
      setDestination("");
      setOdometer("");
    },
  });

  return (
    <div>
      <h2 className="text-xl font-semibold">Trips</h2>
      <form
        className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault();
          createTrip.mutate();
        }}
      >
        <label className="block text-sm font-medium text-slate-700">
          Truck
          <select
            required
            value={truckId}
            onChange={(event) => setTruckId(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          >
            <option value="">Select truck</option>
            {trucks.data?.map((truck) => (
              <option key={truck.id} value={truck.id}>
                {truck.registration_number} - {truck.truck_name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Starting location
          <input
            required
            value={startingLocation}
            onChange={(event) => setStartingLocation(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Destination
          <input
            required
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Starting odometer
          <input
            required
            inputMode="decimal"
            value={odometer}
            onChange={(event) => setOdometer(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </label>
        {createTrip.error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{createTrip.error.message}</p>
        )}
        <button
          type="submit"
          disabled={createTrip.isPending}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white disabled:opacity-60"
        >
          {createTrip.isPending ? "Creating..." : "Start Trip"}
        </button>
      </form>

      <section className="mt-6 space-y-2">
        {trips.data?.map((trip) => (
          <article key={trip.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-medium">{trip.starting_location} to {trip.destination}</p>
            <p className="mt-1 text-sm text-slate-500">{trip.status}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
