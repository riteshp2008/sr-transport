"use client";

import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Employee } from "@/types/admin";

export default function EmployeesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["employees"],
    queryFn: () => apiFetch<Employee[]>("/employees"),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
        <p className="font-semibold">Employees unavailable</p>
        <p className="mt-1 text-sm">{error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Employees</h2>
        <p className="mt-1 text-sm text-slate-500">Active and inactive accounts</p>
      </div>
      {!data?.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <UserRound className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-medium">No employees found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((employee) => (
            <article key={employee.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-blue-50 text-blue-700">
                  {employee.full_name.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium">{employee.full_name}</p>
                  <p className="text-sm text-slate-500">@{employee.username}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-slate-500">{employee.email ?? "No email"}</span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    employee.account_status === "ACTIVE"
                      ? "bg-green-50 text-green-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {employee.account_status}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
