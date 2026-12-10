"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import { enqueueMutation } from "@/lib/offlineQueue";
import type { AssignedTruck } from "@/types/employee";

const activityTypes = [
  "RUNNING",
  "IDLE",
  "MAINTENANCE",
  "BREAKDOWN",
  "WAITING_FOR_DISPATCH",
  "OTHER",
] as const;

export function DailyLogForm() {
  const queryClient = useQueryClient();
  const [truckId, setTruckId] = useState("");
  const [logDate, setLogDate] = useState(
    new Intl.DateTimeFormat("en-CA").format(new Date()),
  );
  const [opening, setOpening] = useState("");
  const [closing, setClosing] = useState("");
  const [activityType, setActivityType] = useState<(typeof activityTypes)[number]>("RUNNING");
  const [remarks, setRemarks] = useState("");
  const [submittedOffline, setSubmittedOffline] = useState(false);

  const trucks = useQuery({
    queryKey: ["daily-log-trucks"],
    queryFn: () => apiFetch<AssignedTruck[]>("/trucks"),
  });
  const availableTrucks = trucks.data?.filter((truck) => truck.is_active) ?? [];

  const submit = useMutation({
    mutationFn: async () => {
      const body = JSON.stringify({
        truck_id: truckId,
        log_date: logDate,
        opening_odometer: opening,
        closing_odometer: closing,
        activity_type: activityType,
        remarks: remarks || null,
        idempotency_key: crypto.randomUUID(),
      });
      try {
        return await apiFetch("/daily-logs", {
          method: "POST",
          body,
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 0) {
          await enqueueMutation({
            id: crypto.randomUUID(),
            path: "/daily-logs",
            method: "POST",
            body,
          });
          return { offline: true };
        }
        throw error;
      }
    },
    onSuccess: (data) => {
      setSubmittedOffline(
        typeof data === "object" &&
          data !== null &&
          "offline" in data &&
          data.offline === true,
      );
      queryClient.invalidateQueries({ queryKey: ["daily-log-trucks"] });
      queryClient.invalidateQueries({ queryKey: ["employee-trucks"] });
      queryClient.invalidateQueries({ queryKey: ["trucks"] });
      setClosing("");
      setRemarks("");
    },
  });

  return (
    <div>
      <h2 className="text-xl font-semibold">Daily Truck Log</h2>
      <form
        className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit.mutate();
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
            {availableTrucks.map((truck) => (
              <option key={truck.id} value={truck.id}>
                {truck.registration_number} - {truck.truck_name}
              </option>
            ))}
          </select>
        </label>
        {!trucks.isLoading && !trucks.error && availableTrucks.length === 0 && (
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            No active trucks are available. Ask an administrator to add or assign a truck.
          </p>
        )}
        <label className="block text-sm font-medium text-slate-700">
          Date
          <input
            required
            type="date"
            value={logDate}
            onChange={(event) => setLogDate(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-slate-700">
            Opening KM
            <input
              required
              inputMode="decimal"
              value={opening}
              onChange={(event) => setOpening(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Closing KM
            <input
              required
              inputMode="decimal"
              value={closing}
              onChange={(event) => setClosing(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Activity
          <select
            value={activityType}
            onChange={(event) =>
              setActivityType(event.target.value as (typeof activityTypes)[number])
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          >
            {activityTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Remarks
          <textarea
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            rows={3}
          />
        </label>
        {trucks.error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {trucks.error.message}
          </p>
        )}
        {submit.error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {submit.error.message}
          </p>
        )}
        {submit.isSuccess && submittedOffline && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Daily log saved locally and pending synchronization.
          </p>
        )}
        {submit.isSuccess && !submittedOffline && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            Daily log submitted successfully.
          </p>
        )}
        <button
          type="submit"
          disabled={submit.isPending || trucks.isLoading || availableTrucks.length === 0}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white disabled:opacity-60"
        >
          {submit.isPending ? "Submitting..." : "Submit Daily Log"}
        </button>
      </form>
    </div>
  );
}
