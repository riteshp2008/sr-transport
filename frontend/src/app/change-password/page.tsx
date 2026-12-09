"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AuthRequestError,
  changePassword,
  clearSession,
  getCurrentUser,
  type UserRole,
} from "@/lib/auth";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = window.sessionStorage.getItem("fleetflow_access_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    void getCurrentUser(token)
      .then((user) => setRole(user.role))
      .catch((caught: unknown) => {
        if (
          caught instanceof AuthRequestError &&
          (caught.status === 401 || caught.status === 403)
        ) {
          clearSession();
          router.replace("/login");
        } else {
          setError("Your account could not be verified. Check your connection and retry.");
        }
      });
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 12) {
      setError("Use a password with at least 12 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const token = window.sessionStorage.getItem("fleetflow_access_token");
      if (!token) {
        router.replace("/login");
        return;
      }
      await changePassword(token, password);
      router.replace(role === "ADMIN" ? "/admin" : "/employee");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Password could not be changed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold text-slate-950">Choose a new password</h1>
        <p className="mt-2 text-sm text-slate-600">
          Use at least 12 characters. You will need this password the next time you sign in.
        </p>
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Confirm password
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !role}
            className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Saving..." : "Update password"}
          </button>
        </form>
      </section>
    </main>
  );
}
