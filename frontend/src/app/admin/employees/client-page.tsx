"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Trash2, UserCheck, UserPlus, UserRound, UserX } from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type {
  Employee,
  EmployeeCreateInput,
  EmployeeUpdateInput,
  RecordDeletionResult,
} from "@/types/admin";

const fieldClassName =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm";

function EmployeeCard({
  employee,
  onDeletionResult,
}: {
  employee: Employee;
  onDeletionResult: (result: RecordDeletionResult) => void;
}) {
  const queryClient = useQueryClient();
  const [newPassword, setNewPassword] = useState("");
  const [confirmingDeactivation, setConfirmingDeactivation] = useState(false);
  const [confirmingDeletion, setConfirmingDeletion] = useState(false);

  const update = useMutation({
    mutationFn: (payload: EmployeeUpdateInput) =>
      apiFetch<Employee>(`/employees/${employee.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["employees"] }),
  });

  const resetPassword = useMutation({
    mutationFn: (password: string) =>
      apiFetch<void>(`/employees/${employee.id}/password`, {
        method: "PUT",
        body: JSON.stringify({ new_password: password }),
      }),
    onSuccess: () => {
      setNewPassword("");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const changeStatus = useMutation({
    mutationFn: (accountStatus: Employee["account_status"]) =>
      apiFetch<Employee>(`/employees/${employee.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ account_status: accountStatus }),
      }),
    onSuccess: () => {
      setConfirmingDeactivation(false);
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const remove = useMutation({
    mutationFn: () =>
      apiFetch<RecordDeletionResult>(`/employees/${employee.id}`, { method: "DELETE" }),
    onSuccess: (result) => {
      setConfirmingDeletion(false);
      onDeletionResult(result);
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  function submitUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    update.mutate({
      full_name: String(values.get("full_name") ?? "").trim(),
      username: String(values.get("username") ?? "").trim(),
      email: String(values.get("email") ?? "").trim() || null,
      phone: String(values.get("phone") ?? "").trim() || null,
    });
  }

  const loginId = employee.email ?? employee.phone ?? "No login ID";
  const isActive = employee.account_status === "ACTIVE";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-blue-50 text-blue-700">
            {employee.full_name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="font-medium">{employee.full_name}</p>
            <p className="text-sm text-slate-500">{loginId}</p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            isActive ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {employee.account_status}
        </span>
      </div>
      {employee.must_change_password && (
        <p className="mt-3 text-xs text-amber-700">Password change required at next login</p>
      )}
      {remove.error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {remove.error.message}
        </p>
      )}

      <details className="mt-4 border-t border-slate-100 pt-3">
        <summary className="cursor-pointer text-sm font-medium text-blue-700">
          Edit employee
        </summary>
        <form onSubmit={submitUpdate} className="mt-3 space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            Full name
            <input
              required
              name="full_name"
              maxLength={200}
              defaultValue={employee.full_name}
              className={fieldClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Username
            <input
              required
              name="username"
              minLength={3}
              maxLength={100}
              defaultValue={employee.username}
              className={fieldClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={employee.email ?? ""}
              required={Boolean(employee.email)}
              className={fieldClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Phone
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91... or 10-digit Indian number"
              defaultValue={employee.phone ?? ""}
              required={Boolean(employee.phone)}
              className={fieldClassName}
            />
          </label>
          {update.error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {update.error.message}
            </p>
          )}
          {update.isSuccess && (
            <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              Employee details updated.
            </p>
          )}
          <button
            type="submit"
            disabled={update.isPending}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {update.isPending ? "Saving..." : "Save changes"}
          </button>
        </form>
      </details>

      <details className="mt-3 border-t border-slate-100 pt-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-blue-700">
          <KeyRound className="h-4 w-4" />
          Reset employee password
        </summary>
        <form
          className="mt-3 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            resetPassword.mutate(newPassword);
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
            Temporary password
            <input
              required
              minLength={12}
              maxLength={128}
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={fieldClassName}
            />
          </label>
          <p className="text-xs text-slate-500">
            Use at least 12 characters. The employee must change it at next login.
          </p>
          {resetPassword.error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {resetPassword.error.message}
            </p>
          )}
          {resetPassword.isSuccess && (
            <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              Password reset. Share the temporary password securely.
            </p>
          )}
          <button
            type="submit"
            disabled={resetPassword.isPending}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {resetPassword.isPending ? "Resetting..." : "Set temporary password"}
          </button>
        </form>
      </details>

      <div className="mt-4 border-t border-slate-100 pt-3">
        {confirmingDeactivation && (
          <p className="mb-2 text-xs text-slate-600">
            Access will be disabled; historical logs and audit records are retained.
          </p>
        )}
        {changeStatus.error && (
          <p role="alert" className="mb-2 text-sm text-red-700">
            {changeStatus.error.message}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={changeStatus.isPending}
            onClick={() => {
              if (isActive && !confirmingDeactivation) {
                setConfirmingDeactivation(true);
                return;
              }
              changeStatus.mutate(isActive ? "INACTIVE" : "ACTIVE");
            }}
            className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
          >
            {isActive ? (
              <UserX className="h-4 w-4" />
            ) : (
              <UserCheck className="h-4 w-4" />
            )}
            {changeStatus.isPending
              ? "Updating..."
              : confirmingDeactivation
                ? "Confirm deactivation"
                : isActive
                  ? "Deactivate account"
                  : "Reactivate account"}
          </button>
          {confirmingDeactivation && (
            <button
              type="button"
              onClick={() => setConfirmingDeactivation(false)}
              className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
          )}
        </div>
        <div className="mt-3">
          {confirmingDeletion && (
            <p className="mb-2 text-xs text-slate-600">
              If linked history exists, the account will be deactivated and its records retained.
            </p>
          )}
          {confirmingDeletion ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
                className="text-sm font-semibold text-red-700 hover:text-red-800 disabled:opacity-60"
              >
                {remove.isPending ? "Processing..." : "Confirm delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDeletion(false)}
                className="text-sm text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDeletion(true)}
              className="inline-flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete employee
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function EmployeesClientPage() {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [loginType, setLoginType] = useState<"email" | "phone">("email");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [deletionNotice, setDeletionNotice] = useState<RecordDeletionResult | null>(null);

  const employees = useQuery({
    queryKey: ["employees"],
    queryFn: () => apiFetch<Employee[]>("/employees"),
  });

  const create = useMutation({
    mutationFn: (payload: EmployeeCreateInput) =>
      apiFetch<Employee>("/employees", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setFullName("");
      setLoginId("");
      setPassword("");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const identifier = loginId.trim();
    create.mutate({
      full_name: fullName.trim(),
      email: loginType === "email" ? identifier : null,
      phone: loginType === "phone" ? identifier : null,
      password,
    });
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Employees</h2>
        <p className="mt-1 text-sm text-slate-500">
          Create, edit, and manage employee access
        </p>
      </div>

      <form
        onSubmit={submitCreate}
        className="mb-6 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-blue-700" />
          <h3 className="text-lg font-semibold">Add employee</h3>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Full name
            <input
              required
              maxLength={200}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className={fieldClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Login ID type
            <select
              value={loginType}
              onChange={(event) => {
                setLoginType(event.target.value as "email" | "phone");
                setLoginId("");
              }}
              className={fieldClassName}
            >
              <option value="email">Email address</option>
              <option value="phone">Phone number</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Employee login ID
            <input
              required
              type={loginType === "email" ? "email" : "tel"}
              autoComplete={loginType === "email" ? "email" : "tel"}
              placeholder={
                loginType === "email"
                  ? "employee@example.com"
                  : "+91... or 10-digit Indian number"
              }
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
              className={fieldClassName}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Temporary password
            <input
              required
              minLength={12}
              maxLength={128}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={fieldClassName}
            />
          </label>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Use at least 12 characters. Phone numbers are confirmed by the admin.
          Password is not stored in FleetFlow or audit records; it is sent to Supabase Auth
          to create the account.
          Employees must change the temporary password at first login.
        </p>
        {create.error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {create.error.message}
          </p>
        )}
        {create.isSuccess && create.data && (
          <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            Account created for {create.data.email ?? create.data.phone}. Share the
            temporary password securely.
          </p>
        )}
        <button
          type="submit"
          disabled={create.isPending}
          className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {create.isPending ? "Creating account..." : "Create employee account"}
        </button>
      </form>

      <div className="mb-3">
        <h3 className="text-lg font-semibold">Employee accounts</h3>
        <p className="text-sm text-slate-500">
          Delete employee access or deactivate an account; historical records are retained.
        </p>
      </div>
      {deletionNotice && (
        <p role="status" className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          {deletionNotice.message}
        </p>
      )}
      {employees.isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      ) : employees.error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
          <p className="font-semibold">Employees unavailable</p>
          <p className="mt-1 text-sm">{employees.error.message}</p>
        </div>
      ) : !employees.data?.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <UserRound className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-medium">No employees found</p>
          <p className="mt-1 text-sm text-slate-500">
            Add an employee account using the form above.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {employees.data.map((employee) => (
            <EmployeeCard
              key={employee.id}
              employee={employee}
              onDeletionResult={setDeletionNotice}
            />
          ))}
        </div>
      )}
    </div>
  );
}
