"use client";

import type { ReactNode } from "react";
import { ClipboardCheck, LayoutDashboard, Route, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OfflineStatus } from "@/components/offline-status";
import { AuthGate } from "@/components/auth-gate";
import { LogoutButton } from "@/components/logout-button";

const navigation = [
  { label: "Today", href: "/employee", icon: LayoutDashboard },
  { label: "Trucks", href: "/employee/trucks", icon: Truck },
  { label: "Trips", href: "/employee/trips", icon: Route },
  { label: "Daily Log", href: "/employee/daily-log", icon: ClipboardCheck },
];

export default function EmployeeLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();

  return (
    <AuthGate role="EMPLOYEE">
      <div className="min-h-screen bg-[#f4f6f9] pb-20 text-slate-950 md:pb-0">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <Link href="/employee" className="flex shrink-0 items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#10243b] text-amber-300">
                <Truck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-bold tracking-tight text-slate-900">FleetFlow</span>
                <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">
                  Shri Rokdeshwar
                </span>
              </span>
            </Link>
            <nav aria-label="Employee navigation" className="hidden items-center gap-1 lg:flex">
              {navigation.map(({ label, href, icon: Icon }) => {
                const isActive = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? "bg-blue-50 text-blue-800"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? "text-amber-700" : ""}`} aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </nav>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 sm:inline-flex">
                Employee workspace
              </span>
              <LogoutButton />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          <div className="mb-5">
            <OfflineStatus />
          </div>
          {children}
        </main>
        <nav
          aria-label="Employee navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 shadow-[0_-8px_24px_rgba(16,36,59,0.08)] backdrop-blur-xl lg:hidden"
        >
          {navigation.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition ${
                  isActive ? "text-blue-800" : "text-slate-500"
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${isActive ? "text-amber-700" : ""}`} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthGate>
  );
}
