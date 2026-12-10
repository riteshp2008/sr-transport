import type { Metadata } from "next";
import Link from "next/link";
import {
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

const capabilities = [
  {
    icon: Truck,
    title: "Know your fleet",
    description: "Keep truck details and availability organized in one shared workspace.",
  },
  {
    icon: Users,
    title: "Keep your team connected",
    description: "Organize employee accounts and shared access to company trucks.",
  },
  {
    icon: ClipboardCheck,
    title: "Stay on top of daily logs",
    description: "Record odometer readings and review recent company activity.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f7fa] text-slate-950">
      <header className="relative z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="Shri Rokdeshwar Transport home">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#10243b] text-amber-300 shadow-md shadow-blue-950/10">
              <Truck className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight text-slate-950 sm:text-base">
                Shri Rokdeshwar
              </span>
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Transport
              </span>
            </span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-5">
            <a
              href="#platform"
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-slate-950 sm:inline-flex"
            >
              Platform
            </a>
            <a
              href="#portals"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#10243b] px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-900"
            >
              Sign in
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </nav>
        </div>
      </header>

      <section className="relative isolate">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_10%,rgba(59,130,246,0.08),transparent_38%),radial-gradient(ellipse_at_85%_70%,rgba(245,158,11,0.09),transparent_32%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-24">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-900 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Transport operations, in sync
            </p>
            <h1 className="mt-6 text-[2.7rem] font-bold leading-[1.06] tracking-[-0.045em] text-[#10243b] sm:text-6xl lg:text-[4.25rem]">
              Keep your fleet
              <span className="mt-1 block text-blue-700">moving forward.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              FleetFlow brings vehicles and daily records together for
              Shri Rokdeshwar Transport — clear tools for the people who keep
              daily operations on track.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#portals"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-[#10243b] shadow-lg shadow-amber-900/10 transition hover:-translate-y-0.5 hover:bg-amber-300"
              >
                Choose your workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#platform"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Explore the platform
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Role-aware access
              </span>
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-700" aria-hidden="true" />
                One shared fleet
              </span>
              <span className="inline-flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Daily records
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-2xl">
            <div aria-hidden="true" className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-blue-200/40 via-transparent to-amber-200/50 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#10243b] via-[#173b5e] to-[#205577] p-5 text-white shadow-2xl shadow-blue-950/20 sm:p-7">
              <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />
              <div className="relative flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">
                    FleetFlow workspace
                  </p>
                  <h2 className="mt-1 text-lg font-bold tracking-tight sm:text-xl">
                    Every part of the journey, connected.
                  </h2>
                </div>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-amber-300">
                  <Truck className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <div className="relative mt-6 h-[230px] overflow-hidden rounded-2xl border border-white/10 bg-[#0b1c30]/40 sm:h-[270px]">
                <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:32px_32px]" />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 640 300"
                  className="absolute inset-0 h-full w-full"
                  fill="none"
                >
                  <path
                    d="M-20 217C80 217 84 78 196 78C302 78 296 222 408 222C506 222 511 106 660 106"
                    stroke="rgba(147,197,253,0.5)"
                    strokeDasharray="8 10"
                    strokeLinecap="round"
                    strokeWidth="3"
                  />
                  <path
                    d="M-20 217C80 217 84 78 196 78C302 78 296 222 408 222C506 222 511 106 660 106"
                    stroke="url(#routeGlow)"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <defs>
                    <linearGradient id="routeGlow" x1="30" x2="592" y1="230" y2="94" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FBBF24" />
                      <stop offset="1" stopColor="#67E8F9" />
                    </linearGradient>
                  </defs>
                  <circle cx="196" cy="78" r="8" fill="#FBBF24" />
                  <circle cx="408" cy="222" r="8" fill="#67E8F9" />
                  <circle cx="196" cy="78" r="16" stroke="rgba(251,191,36,0.35)" />
                  <circle cx="408" cy="222" r="16" stroke="rgba(103,232,249,0.35)" />
                </svg>
                <div className="absolute left-[18%] top-[14%] rounded-xl border border-white/10 bg-[#10243b]/90 px-3 py-2 shadow-lg backdrop-blur">
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Fleet</p>
                  <p className="mt-0.5 text-xs font-semibold text-white">Vehicle records</p>
                </div>
                <div className="absolute bottom-[13%] right-[12%] rounded-xl border border-white/10 bg-[#10243b]/90 px-3 py-2 shadow-lg backdrop-blur">
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Daily logs</p>
                  <p className="mt-0.5 text-xs font-semibold text-white">Shared visibility</p>
                </div>
                <span className="absolute left-[47%] top-[44%] grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-amber-300 shadow-xl backdrop-blur">
                  <Truck className="h-7 w-7" aria-hidden="true" />
                </span>
                <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold text-blue-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  One company workspace
                </span>
              </div>

              <div className="relative mt-4 grid grid-cols-3 gap-2">
                {[
                  { icon: Truck, label: "Fleet" },
                  { icon: ClipboardCheck, label: "Daily logs" },
                  { icon: Users, label: "Team" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-2 py-3 text-xs font-semibold text-blue-50">
                    <Icon className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="portals" className="scroll-mt-8 border-y border-slate-200/80 bg-white px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-800">
                Workspace access
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#10243b] sm:text-4xl">
                Start in the right place.
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
                Choose your role to sign in. Your account permissions are verified securely after authentication.
              </p>
            </div>
            <span className="hidden items-center gap-2 text-xs font-semibold text-slate-500 sm:inline-flex">
              <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Secure, role-based workspaces
            </span>
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <Link
              href="/login?portal=admin"
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-[#f7f9fc] p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:bg-white hover:shadow-xl hover:shadow-blue-950/5 sm:p-8"
            >
              <div aria-hidden="true" className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-blue-100/70 transition group-hover:scale-125" />
              <div className="relative flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#10243b] text-amber-300 shadow-md shadow-blue-950/10">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-5 w-5 text-slate-400 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-blue-800" aria-hidden="true" />
              </div>
              <h3 className="relative mt-7 text-xl font-bold tracking-tight text-slate-950">Admin workspace</h3>
              <p className="relative mt-2 max-w-md text-sm leading-6 text-slate-600">
                Manage company trucks and employee accounts, review daily operations, and keep an eye on reports.
              </p>
              <span className="relative mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-900">
                Continue as admin <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/login?portal=employee"
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-[#f7f9fc] p-6 transition hover:-translate-y-1 hover:border-amber-200 hover:bg-white hover:shadow-xl hover:shadow-amber-950/5 sm:p-8"
            >
              <div aria-hidden="true" className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-100/70 transition group-hover:scale-125" />
              <div className="relative flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-400 text-[#10243b] shadow-md shadow-amber-900/10">
                  <Truck className="h-6 w-6" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-5 w-5 text-slate-400 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-amber-800" aria-hidden="true" />
              </div>
              <h3 className="relative mt-7 text-xl font-bold tracking-tight text-slate-950">Employee workspace</h3>
              <p className="relative mt-2 max-w-md text-sm leading-6 text-slate-600">
                Record truck readings, browse the shared fleet, and review the company&apos;s last seven days of activity.
              </p>
              <span className="relative mt-6 inline-flex items-center gap-2 text-sm font-bold text-amber-900">
                Continue as employee <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section id="platform" className="px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-800">
              Built for daily operations
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#10243b] sm:text-4xl">
              Less chasing. More clarity.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
              Practical tools that keep the fleet, the records, and the people connected.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {capabilities.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5"
              >
                <div className="flex items-center justify-between">
                  <span className={`grid h-11 w-11 place-items-center rounded-2xl ${
                    index === 0 ? "bg-blue-50 text-blue-800" : index === 1 ? "bg-violet-50 text-violet-800" : "bg-amber-50 text-amber-800"
                  }`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold tracking-[0.12em] text-slate-300">0{index + 1}</span>
                </div>
                <h3 className="mt-5 font-bold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[#10243b] px-5 py-8 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Truck className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <p className="font-bold">Shri Rokdeshwar Transport</p>
          </div>
          <p className="text-xs text-slate-400">FleetFlow · Transport operations workspace</p>
          <Link
            href="#portals"
            className="inline-flex items-center gap-2 text-sm font-bold text-amber-300 transition hover:text-amber-200"
          >
            Sign in
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </main>
  );
}
