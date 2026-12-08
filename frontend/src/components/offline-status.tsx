"use client";

import { CloudOff, RefreshCw, Wifi } from "lucide-react";
import { useOfflineSync } from "@/hooks/useOfflineSync";

export function OfflineStatus() {
  const { online, pendingCount, failedCount, sync } = useOfflineSync();

  return (
    <div
      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
        online
          ? "border-slate-200 bg-white text-slate-600"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      <div className="flex items-center gap-2">
        {online ? <Wifi className="h-4 w-4" /> : <CloudOff className="h-4 w-4" />}
        <span>
          {online ? "Online" : "Offline"}
          {pendingCount > 0 ? ` · ${pendingCount} pending` : ""}
          {failedCount > 0 ? ` · ${failedCount} failed` : ""}
        </span>
      </div>
      <button
        type="button"
        onClick={() => void sync()}
        disabled={!online}
        className="grid h-7 w-7 place-items-center rounded-md hover:bg-slate-100 disabled:opacity-40"
        aria-label="Synchronize pending records"
      >
        <RefreshCw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
