import { clearSession, refreshAccessToken } from "@/lib/auth";

export const API_URL =
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token =
    typeof window === "undefined"
      ? null
      : window.sessionStorage.getItem("fleetflow_access_token");

  const request = (accessToken: string | null) =>
    fetch(`${API_URL}/api/v1${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
    });

  let response: Response;
  try {
    response = await request(token);
    if (response.status === 401 && token) {
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken) response = await request(refreshedToken);
    }
  } catch {
    throw new ApiError("Network connection unavailable", 0);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      clearSession();
      window.dispatchEvent(new Event("fleetflow:unauthorized"));
    }
    const message =
      body?.error?.message ??
      body?.detail ??
      "The request could not be completed";
    throw new ApiError(message, response.status);
  }
  return body as T;
}
