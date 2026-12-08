import { openDB, type DBSchema } from "idb";

export type SyncState =
  | "LOCAL_PENDING"
  | "SYNCING"
  | "SYNCED"
  | "SYNC_FAILED";

export interface QueuedMutation {
  id: string;
  path: string;
  method: "POST" | "PATCH";
  body: string;
  state: SyncState;
  createdAt: string;
  retryCount: number;
  lastError?: string;
  serverId?: string;
}

interface FleetFlowDB extends DBSchema {
  mutations: {
    key: string;
    value: QueuedMutation;
  };
}

async function getDb() {
  return openDB<FleetFlowDB>("fleetflow-offline", 1, {
    upgrade(db) {
      db.createObjectStore("mutations", { keyPath: "id" });
    },
  });
}

export async function enqueueMutation(
  mutation: Omit<QueuedMutation, "state" | "createdAt" | "retryCount">,
) {
  const db = await getDb();
  await db.put("mutations", {
    ...mutation,
    state: "LOCAL_PENDING",
    createdAt: new Date().toISOString(),
    retryCount: 0,
  });
}

export async function listPendingMutations() {
  const db = await getDb();
  return db.getAll("mutations");
}

export async function updateQueuedMutation(id: string, patch: Partial<QueuedMutation>) {
  const db = await getDb();
  const item = await db.get("mutations", id);
  if (!item) return;
  await db.put("mutations", { ...item, ...patch });
}

export async function deleteQueuedMutation(id: string) {
  const db = await getDb();
  await db.delete("mutations", id);
}
