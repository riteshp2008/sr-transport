import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ClipboardCheck,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Shri Rokdeshwar Transport | FleetFlow",
  description:
    "Manage fleet operations, daily logs, and team access with FleetFlow for Shri Rokdeshwar Transport.",
};

const platformFeatures = [
  {
    icon: Truck,
    title: "Fleet operations",
    description: "Keep truck details and day-to-day fleet activity in one workspace.",
  },
  {
    icon: ClipboardCheck,
    title: "Daily records",
    description: "Submit and review odometer readings and daily activity logs.",
  },
  {
    icon: Users,
    title: "Team access",
    description: "Give administrators and employees clear, role-based workspaces.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f8fa] text-slate-950">
      <header className="border-b border-white/10 bg-[#071b32] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="Shri Rokdeshwar Transport home">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-400 text-[#071b32]">
              <Truck className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-wide sm:text-base">
                Shri Rokdeshwar
              </span>
              <span className="block text-xs font-medium uppercase tracking-[0.2em] text-slate-300">
                Transport
              </span>
            </span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-4">
            <a
              href="#platform"
              className="hidden rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:text-white sm:inline-flex"
            >
              Platform
            </a>
            <a
              href="#portals"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-semibold text-[#071b32] transition hover:bg-amber-100 sm:px-4"
            >
              Sign in
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </nav>
        </div>
      </header>

      <section className="relative isolate overflow-hidden bg-[#071b32] text-white">
        <div
          aria-hidden="true"
          className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:py-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Transport operations, connected
            </p>
            <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Every journey,
              <span className="block text-amber-300">managed with care.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              FleetFlow brings trucks, daily records, and team access together
              for Shri Rokdeshwar Transport - so the work behind every journey
              stays clear and connected.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#portals"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-semibold text-[#071b32] shadow-lg shadow-amber-950/20 transition hover:bg-amber-300"
              >
                Choose your portal
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#platform"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 font-medium text-white transition hover:bg-white/10"
              >
                Explore FleetFlow
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div
              aria-hidden="true"
              className="absolute inset-8 rounded-full border border-dashed border-slate-400/20"
            />
            <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/20 backdrop-blur sm:p-7">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-400 text-[#071b32]">
                    <Truck className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-semibold">FleetFlow</p>
                    <p className="text-sm text-slate-400">Transport workspace</p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs font-medium text-emerald-200">
                  Connected operations
                </span>
              </div>
              <div className="relative my-7 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <div className="absolute left-[12%] right-[12%] top-1/2 border-t border-dashed border-blue-300/40" />
                <div className="relative rounded-2xl border border-white/10 bg-[#0b2746] p-4">
                  <span className="mb-3 grid h-9 w-9 place-items-center rounded-lg bg-blue-400/15 text-blue-200">
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold">Fleet</p>
                  <p className="mt-1 text-xs text-slate-400">Truck records</p>
                </div>
                <span className="relative grid h-9 w-9 place-items-center rounded-full border border-amber-300/30 bg-[#071b32] text-amber-300">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="relative rounded-2xl border border-white/10 bg-[#0b2746] p-4">
                  <span className="mb-3 grid h-9 w-9 place-items-center rounded-lg bg-amber-300/15 text-amber-200">
                    <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold">Daily logs</p>
                  <p className="mt-1 text-xs text-slate-400">Recent activity</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.06] p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                    <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    Admin access
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Fleet and team management
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.06] p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                    <Users className="h-4 w-4 text-blue-300" aria-hidden="true" />
                    Employee access
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Daily work and records
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">
              One workspace, shaped around the people who keep every journey moving.
            </p>
          </div>
        </div>
      </section>

      <section id="portals" className="scroll-mt-8 bg-white px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              Workspace access
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Choose your portal
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Sign in to the workspace that matches your role. Your account permissions
              are verified by the system after sign-in.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Link
              href="/login?portal=admin"
              className="group rounded-2xl border border-slate-200 bg-[#f8fafc] p-6 transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-xl hover:shadow-slate-900/5 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#0b1f3a] text-white">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="h-5 w-5 text-slate-400 transition group-hover:text-blue-700"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-6 text-xl font-semibold text-slate-950">Admin login</h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
                Manage trucks and employee accounts, review company daily logs, and
                access fleet reports.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-800">
                Continue as admin
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/login?portal=employee"
              className="group rounded-2xl border border-slate-200 bg-[#f8fafc] p-6 transition hover:-translate-y-0.5 hover:border-amber-300 hover:bg-white hover:shadow-xl hover:shadow-slate-900/5 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber-400 text-[#071b32]">
                  <Truck className="h-6 w-6" aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="h-5 w-5 text-slate-400 transition group-hover:text-amber-700"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-6 text-xl font-semibold text-slate-950">Employee login</h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
                Submit daily truck logs, review recent records, and access your assigned
                fleet workspace.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-amber-800">
                Continue as employee
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section id="platform" className="px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              Built for daily operations
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              A clearer view of the work behind every trip.
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {platformFeatures.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-800">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-semibold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[#071b32] px-5 py-8 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold">Shri Rokdeshwar Transport</p>
          <p className="text-sm text-slate-400">
            FleetFlow - transport operations workspace
          </p>
          <Link
            href="#portals"
            className="inline-flex items-center gap-2 text-sm font-medium text-amber-300 hover:text-amber-200"
          >
            Sign in
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </main>
  );
}
