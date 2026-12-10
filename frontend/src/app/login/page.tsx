"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  clearSession,
  storeSession,
  getCurrentUser,
  requestPasswordReset,
  signInWithPassword,
} from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("logout") === "warning") {
      queueMicrotask(() =>
        setError("Signed out on this device, but server session revocation failed."),
      );
    }
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = fragment.get("access_token");
    if (accessToken) {
      storeSession(accessToken, fragment.get("refresh_token"));
      window.history.replaceState(null, "", window.location.pathname);
      router.replace("/change-password");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      if (resetMode) {
        if (!identifier.includes("@")) {
          throw new Error("Ask an administrator to reset a phone-based account password.");
        }
        await requestPasswordReset(identifier.trim(), `${window.location.origin}/login`);
        setMessage("If the account exists, a password reset email has been sent.");
        return;
      }
      const session = await signInWithPassword(identifier.trim(), password);
      storeSession(session.accessToken, session.refreshToken);
      const user = await getCurrentUser(session.accessToken);
      if (user.must_change_password) {
        router.replace("/change-password");
        return;
      }
      router.replace(user.role === "ADMIN" ? "/admin" : "/employee");
    } catch (caught) {
      clearSession();
      setError(caught instanceof Error ? caught.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7">
          <p className="text-sm font-semibold text-blue-700">SR Transports</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-950">FleetFlow</h1>
          <p className="mt-1 text-sm text-slate-600">
            {resetMode ? "Reset your password" : "Sign in to your fleet workspace"}
          </p>
        </div>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Email or phone number
            <input
              type="text"
              autoComplete="username"
              placeholder="name@example.com or +91..."
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          {!resetMode && (
            <label className="block text-sm font-medium text-slate-700">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </label>
          )}
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : resetMode
                ? "Send reset email"
                : "Sign in"}
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            setResetMode((value) => !value);
            setError("");
            setMessage("");
          }}
          className="mt-4 text-sm font-medium text-blue-700 hover:underline"
        >
          {resetMode ? "Back to sign in" : "Forgot password?"}
        </button>
      </section>
    </main>
  );
}
