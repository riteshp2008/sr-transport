"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Truck as TruckIcon } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  RecordDeletionResult,
  Truck as TruckRecord,
  TruckCreateInput,
  TruckStatus,
} from "@/types/admin";

type TruckFormState = Omit<TruckCreateInput, "capacity" | "model" | "notes"> & {
  capacity: string;
  model: string;
  notes: string;
};

const createEmptyForm = (): TruckFormState => ({
  registration_number: "",
  truck_name: "",
  truck_type: "",
  capacity: "",
  model: "",
  current_odometer: "0",
  status: "AVAILABLE",
  notes: "",
});

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm";

export default function TrucksClientPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TruckFormState>(createEmptyForm);
  const [confirmingDeletion, setConfirmingDeletion] = useState<string | null>(null);
  const [deletionNotice, setDeletionNotice] = useState<RecordDeletionResult | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["trucks"],
    queryFn: () => apiFetch<TruckRecord[]>("/trucks"),
  });

  const create = useMutation({
    mutationFn: (payload: TruckCreateInput) =>
      apiFetch<TruckRecord>("/trucks", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trucks"] });
      setForm(createEmptyForm());
    },
  });

  const archive = useMutation({
    mutationFn: (truckId: string) =>
      apiFetch(`/trucks/${truckId}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: false }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trucks"] }),
  });

  const remove = useMutation({
    mutationFn: (truckId: string) =>
      apiFetch<RecordDeletionResult>(`/trucks/${truckId}`, { method: "DELETE" }),
    onSuccess: (result) => {
      setConfirmingDeletion(null);
      setDeletionNotice(result);
      queryClient.invalidateQueries({ queryKey: ["trucks"] });
    },
  });

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate({
      registration_number: form.registration_number.trim(),
      truck_name: form.truck_name.trim(),
      truck_type: form.truck_type.trim(),
      capacity: form.capacity.trim() || null,
      model: form.model.trim() || null,
      current_odometer: form.current_odometer,
      status: form.status,
      notes: form.notes.trim() || null,
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Trucks</h2>
        <p className="mt-1 text-sm text-slate-500">Fleet inventory</p>
      </div>

      <form
        onSubmit={submit}
        className="mb-6 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <h3 className="text-lg font-semibold">Register a truck</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Truck name
            <input
              required
              maxLength={200}
              value={form.truck_name}
              onChange={(event) => setForm({ ...form, truck_name: event.target.value })}
              className={inputClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Registration number
            <input
              required
              maxLength={50}
              value={form.registration_number}
              onChange={(event) =>
                setForm({ ...form, registration_number: event.target.value })
              }
              className={inputClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Truck type
            <input
              required
              maxLength={100}
              value={form.truck_type}
              onChange={(event) => setForm({ ...form, truck_type: event.target.value })}
              className={inputClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Capacity
            <input
              maxLength={100}
              value={form.capacity}
              onChange={(event) => setForm({ ...form, capacity: event.target.value })}
              className={inputClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Model
            <input
              maxLength={100}
              value={form.model}
              onChange={(event) => setForm({ ...form, model: event.target.value })}
              className={inputClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Current odometer (km)
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.current_odometer}
              onChange={(event) =>
                setForm({ ...form, current_odometer: event.target.value })
              }
              className={inputClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Status
            <select
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value as TruckStatus })
              }
              className={inputClassName}
            >
              <option value="AVAILABLE">Available</option>
              <option value="IN_TRANSIT">In transit</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="IDLE">Idle</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Notes
            <textarea
              maxLength={2000}
              rows={3}
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              className={inputClassName}
            />
          </label>
        </div>
        {create.error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {create.error.message}
          </p>
        )}
        {create.isSuccess && (
          <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            Truck added successfully.
          </p>
        )}
        <button
          type="submit"
          disabled={create.isPending}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {create.isPending ? "Adding truck..." : "Add truck"}
        </button>
      </form>

      {deletionNotice && (
        <p role="status" className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          {deletionNotice.message}
        </p>
      )}
      {remove.error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {remove.error.message}
        </p>
      )}
      {archive.error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {archive.error.message}
        </p>
      )}

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
          <p className="font-semibold">Trucks unavailable</p>
          <p className="mt-1 text-sm">{error.message}</p>
        </div>
      ) : !data?.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <TruckIcon className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-medium">No trucks found</p>
          <p className="mt-1 text-sm text-slate-500">
            Use the registration form above to add your first truck.
          </p>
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
                  <td className="px-5 py-4">
                    <span>{truck.status}</span>
                    {!truck.is_active && (
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                        Archived
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">{truck.current_odometer} km</td>
                  <td className="px-5 py-4 text-right">
                    {confirmingDeletion === truck.id ? (
                      <div className="flex flex-col items-end gap-2">
                        <span className="max-w-56 text-left text-xs text-slate-600">
                          Linked history will be kept and the truck archived.
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => remove.mutate(truck.id)}
                            disabled={remove.isPending}
                            className="text-sm font-semibold text-red-700 hover:text-red-800 disabled:opacity-60"
                          >
                            {remove.isPending ? "Processing..." : "Confirm delete"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingDeletion(null)}
                            className="text-sm text-slate-600 hover:text-slate-900"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-3">
                        {truck.is_active && (
                          <button
                            type="button"
                            onClick={() => archive.mutate(truck.id)}
                            disabled={archive.isPending}
                            className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-60"
                          >
                            Archive
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDeletionNotice(null);
                            setConfirmingDeletion(truck.id);
                          }}
                          className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700"
                          aria-label={`Delete ${truck.truck_name}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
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
