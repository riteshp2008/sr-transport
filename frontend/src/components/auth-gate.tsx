"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AuthRequestError,
  clearSession,
  getCurrentUser,
  type UserRole,
} from "@/lib/auth";

export function AuthGate({
  role,
  children,
}: Readonly<{ role: UserRole; children: ReactNode }>) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const handleUnauthorized = () => router.replace("/login");
    window.addEventListener("fleetflow:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("fleetflow:unauthorized", handleUnauthorized);
  }, [router]);

  useEffect(() => {
    let active = true;
    const token = window.sessionStorage.getItem("fleetflow_access_token");
    if (!token) {
      router.replace("/login");
      return () => {
        active = false;
      };
    }

    void getCurrentUser(token)
      .then((user) => {
        if (!active) return;
        if (user.role !== role) {
          router.replace(user.role === "ADMIN" ? "/admin" : "/employee");
          return;
        }
        if (user.must_change_password) {
          router.replace("/change-password");
          return;
        }
        setAuthorized(true);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (
          caught instanceof AuthRequestError &&
          (caught.status === 401 || caught.status === 403)
        ) {
          clearSession();
          router.replace("/login");
          return;
        }
        setError("Your account could not be verified. Check your connection and retry.");
      });

    return () => {
      active = false;
    };
  }, [attempt, role, router]);

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6">
        <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold">Account verification unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError("");
              setAttempt((value) => value + 1);
            }}
            className="mt-5 rounded-lg bg-blue-700 px-4 py-2.5 font-medium text-white"
          >
            Retry
          </button>
        </section>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 text-sm text-slate-600">
        Verifying your account...
      </main>
    );
  }

  return children;
}
