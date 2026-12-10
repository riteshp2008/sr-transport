"use client";

import type { ReactNode } from "react";
import {
  Activity,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthGate } from "@/components/auth-gate";
import { LogoutButton } from "@/components/logout-button";

const navigation = [
  { label: "Overview", shortLabel: "Home", href: "/admin", icon: LayoutDashboard },
  { label: "Fleet", shortLabel: "Fleet", href: "/admin/trucks", icon: Truck },
  { label: "Daily logs", shortLabel: "Logs", href: "/admin/daily-log", icon: ClipboardCheck },
  { label: "Team", shortLabel: "Team", href: "/admin/employees", icon: Users },
  { label: "Reports", shortLabel: "Reports", href: "/admin/reports", icon: FileBarChart },
];

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const activePage =
    navigation.find(({ href }) =>
      href === "/admin" ? pathname === href : pathname.startsWith(href),
    ) ?? navigation[0];

  return (
    <AuthGate role="ADMIN">
      <div className="min-h-screen bg-[#f4f6f9] pb-20 text-slate-950 md:pb-0">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-white/10 bg-[#10243b] px-5 py-6 text-white md:flex">
          <Link href="/admin" className="flex items-center gap-3 px-2">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-400 text-[#10243b] shadow-lg shadow-amber-950/20">
              <Truck className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-bold tracking-tight">FleetFlow</span>
              <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
                Shri Rokdeshwar
              </span>
            </span>
          </Link>
          <div className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Workspace
          </div>
          <nav aria-label="Admin navigation" className="space-y-1.5">
            {navigation.map(({ label, href, icon: Icon }) => {
              const isActive = activePage.href === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-white text-[#10243b] shadow-md shadow-black/10"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] ${
                      isActive ? "text-amber-700" : "text-slate-400 group-hover:text-amber-300"
                    }`}
                    aria-hidden="true"
                  />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Activity className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Company workspace
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Fleet, team, and daily records in one place.
            </p>
          </div>
        </aside>

        <main className="md:pl-[264px]">
          <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-xl md:px-8">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#10243b] text-amber-300 md:hidden">
                  <Truck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Administration
                  </p>
                  <h1 className="truncate text-base font-bold tracking-tight text-slate-900 md:text-lg">
                    {activePage.label === "Overview" ? "Operations overview" : activePage.label}
                  </h1>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <Link
                  href="/change-password"
                  className="hidden text-sm font-semibold text-slate-600 transition hover:text-blue-700 sm:inline"
                >
                  Change password
                </Link>
                <LogoutButton />
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-[1440px] p-4 sm:p-6 md:p-8">{children}</div>
        </main>
        <nav
          aria-label="Admin navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-2 shadow-[0_-8px_24px_rgba(16,36,59,0.08)] backdrop-blur-xl md:hidden"
        >
          {navigation.map(({ shortLabel, href, icon: Icon }) => {
            const isActive = activePage.href === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition ${
                  isActive ? "text-blue-800" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${isActive ? "text-amber-700" : ""}`} aria-hidden="true" />
                {shortLabel}
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthGate>
  );
}
