import type { ReactNode } from "react";
import { ClipboardCheck, LayoutDashboard, Truck, Users, FileBarChart } from "lucide-react";
import Link from "next/link";
import { AuthGate } from "@/components/auth-gate";
import { LogoutButton } from "@/components/logout-button";

const navigation = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Trucks", href: "/admin/trucks", icon: Truck },
  { label: "Daily Log", href: "/admin/daily-log", icon: ClipboardCheck },
  { label: "Employees", href: "/admin/employees", icon: Users },
  { label: "Reports", href: "/admin/reports", icon: FileBarChart },
];

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <AuthGate role="ADMIN">
      <div className="min-h-screen bg-slate-100 text-slate-950">
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-slate-200 bg-[#0b1f3a] px-4 py-6 text-white md:block">
          <Link href="/admin" className="mb-8 flex items-center gap-3 px-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500 text-lg font-bold">
              FF
            </div>
            <div>
              <div className="font-semibold">FleetFlow</div>
              <div className="text-xs text-slate-300">SR Transports</div>
            </div>
          </Link>
          <nav className="space-y-1">
            {navigation.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="md:pl-64">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur md:px-8">
            <div className="mx-auto flex max-w-7xl items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Administration
                </p>
                <h1 className="text-lg font-semibold">Fleet operations</h1>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/change-password"
                  className="text-sm font-medium text-blue-700 hover:underline"
                >
                  Change password
                </Link>
                <LogoutButton />
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-7xl p-4 md:p-8">{children}</div>
        </main>
      </div>
    </AuthGate>
  );
}
