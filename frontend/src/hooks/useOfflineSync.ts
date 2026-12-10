"use client";

import { useCallback, useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { refreshAccessToken } from "@/lib/auth";
import {
  deleteQueuedMutation,
  listPendingMutations,
  updateQueuedMutation,
} from "@/lib/offlineQueue";

export function useOfflineSync() {
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);

  const refresh = useCallback(async () => {
    const items = await listPendingMutations();
    setPendingCount(items.filter((item) => item.state !== "SYNCED").length);
    setFailedCount(items.filter((item) => item.state === "SYNC_FAILED").length);
  }, []);

  const sync = useCallback(async () => {
    if (!navigator.onLine) {
      setOnline(false);
      return;
    }

    const token = window.sessionStorage.getItem("fleetflow_access_token");
    if (!token) return;

    const items = await listPendingMutations();
    for (const item of items) {
      if (item.state === "SYNCED" || item.state === "SYNCING") continue;
      await updateQueuedMutation(item.id, { state: "SYNCING" });
      try {
        const request = (accessToken: string) =>
          fetch(`${API_URL}/api/v1${item.path}`, {
          method: item.method,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: item.body,
        });
        let response = await request(token);
        if (response.status === 401) {
          const refreshedToken = await refreshAccessToken();
          if (refreshedToken) response = await request(refreshedToken);
          else window.dispatchEvent(new Event("fleetflow:unauthorized"));
        }
        const body = await response.json().catch(() => null);
        if (!response.ok) {
          const temporary =
            response.status === 408 ||
            response.status === 429 ||
            response.status >= 500;
          await updateQueuedMutation(item.id, {
            state: temporary ? "LOCAL_PENDING" : "SYNC_FAILED",
            retryCount: item.retryCount + 1,
            lastError:
              body?.error?.message ??
              body?.detail ??
              `Server returned ${response.status}`,
          });
          continue;
        }
        await updateQueuedMutation(item.id, {
          state: "SYNCED",
          serverId: body?.id,
        });
        await deleteQueuedMutation(item.id);
      } catch (error) {
        await updateQueuedMutation(item.id, {
          state: "LOCAL_PENDING",
          retryCount: item.retryCount + 1,
          lastError:
            error instanceof Error ? error.message : "Network connection unavailable",
        });
      }
    }
    await refresh();
  }, [refresh]);

  useEffect(() => {
    queueMicrotask(() => setOnline(navigator.onLine));
    const handleOnline = () => {
      setOnline(true);
      void sync();
    };
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    queueMicrotask(() => void refresh());
    if (navigator.onLine) queueMicrotask(() => void sync());

    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
          console.error("Service worker registration failed", error);
        });
      } else {
        void navigator.serviceWorker
          .getRegistration("/sw.js")
          .then(async (registration) => {
            await registration?.unregister();
            const cacheNames = await caches.keys();
            await Promise.all(
              cacheNames
                .filter((name) => name.startsWith("fleetflow-shell-"))
                .map((name) => caches.delete(name)),
            );
          })
          .catch((error: unknown) => {
            console.error("Development service worker cleanup failed", error);
          });
      }
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refresh, sync]);

  return { online, pendingCount, failedCount, sync };
}
