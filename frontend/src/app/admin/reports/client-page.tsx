"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { API_URL } from "@/lib/api";
import { refreshAccessToken } from "@/lib/auth";

export default function ReportsClientPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      const today = new Date();
      const formatLocalDate = (date: Date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      setStartDate(formatLocalDate(new Date(today.getFullYear(), today.getMonth(), 1)));
      setEndDate(formatLocalDate(today));
    });
  }, []);

  async function generateReport() {
    setLoading(true);
    setError("");
    try {
      let token = window.sessionStorage.getItem("fleetflow_access_token");
      const request = (accessToken: string | null) =>
        fetch(`${API_URL}/api/v1/reports/export`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            report_type: "CUSTOM",
            start_date: startDate,
            end_date: endDate,
          }),
        });
      let response = await request(token);
      if (response.status === 401 && token) {
        token = await refreshAccessToken();
        if (token) response = await request(token);
        else window.dispatchEvent(new Event("fleetflow:unauthorized"));
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.detail ?? "Report could not be generated");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `fleetflow_${startDate}_to_${endDate}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Report failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Excel Reports</h2>
        <p className="mt-1 text-sm text-slate-500">
          Generate a formatted workbook for a selected period
        </p>
      </div>
      <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Start date
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            End date
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
        </div>
        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() => void generateReport()}
          disabled={loading || !startDate || !endDate}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {loading ? "Generating workbook..." : "Generate Excel Report"}
        </button>
      </section>
    </div>
  );
}
