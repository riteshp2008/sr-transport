import type { ReactNode } from "react";
import { ClipboardCheck, LayoutDashboard, Route, Truck } from "lucide-react";
import Link from "next/link";
import { OfflineStatus } from "@/components/offline-status";
import { AuthGate } from "@/components/auth-gate";
import { LogoutButton } from "@/components/logout-button";

const navigation = [
  { label: "Today", href: "/employee", icon: LayoutDashboard },
  { label: "My Trucks", href: "/employee/trucks", icon: Truck },
  { label: "Trips", href: "/employee/trips", icon: Route },
  { label: "Daily Log", href: "/employee/daily-log", icon: ClipboardCheck },
];

export default function EmployeeLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <AuthGate role="EMPLOYEE">
      <div className="min-h-screen bg-slate-100 pb-20 text-slate-950 md:pb-0">
        <header className="border-b border-slate-200 bg-[#0b1f3a] px-4 py-4 text-white">
          <div className="mx-auto flex max-w-3xl items-center justify-between">
            <div>
              <p className="text-xs text-slate-300">SR Transports</p>
              <h1 className="font-semibold">FleetFlow</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs">Employee</span>
              <LogoutButton />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-3xl p-4">
          <div className="mb-3">
            <OfflineStatus />
          </div>
          {children}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-slate-200 bg-white px-2 py-2 md:hidden">
          {navigation.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="flex flex-col items-center gap-1 py-1 text-xs text-slate-600">
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </AuthGate>
  );
}
