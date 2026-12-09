"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth";

export function LogoutButton() {
  const router = useRouter();

  async function handleSignOut() {
    try {
      await signOut();
      router.replace("/login");
    } catch {
      router.replace("/login?logout=warning");
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      className="rounded-lg border border-current px-3 py-2 text-sm font-medium text-current hover:bg-current/10"
    >
      Sign out
    </button>
  );
}
