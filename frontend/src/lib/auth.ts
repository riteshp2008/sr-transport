export type UserRole = "ADMIN" | "EMPLOYEE";

export interface AuthenticatedUser {
  id: string;
  company_id: string;
  auth_user_id: string;
  full_name: string;
  username: string;
  role: UserRole;
  account_status: "ACTIVE" | "INACTIVE";
  must_change_password: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
}

export class AuthRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let refreshRequest: Promise<string | null> | null = null;

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase authentication is not configured");
  }
  return { url: url.replace(/\/$/, ""), anonKey };
}

export function storeSession(accessToken: string, refreshToken?: string | null) {
  window.sessionStorage.setItem("fleetflow_access_token", accessToken);
  if (refreshToken) {
    window.sessionStorage.setItem("fleetflow_refresh_token", refreshToken);
  }
}

export function clearSession() {
  window.sessionStorage.removeItem("fleetflow_access_token");
  window.sessionStorage.removeItem("fleetflow_refresh_token");
}

export async function signInWithPassword(identifier: string, password: string) {
  const { url, anonKey } = getSupabaseConfig();
  const credentials = identifier.includes("@")
    ? { email: identifier }
    : { phone: identifier };
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...credentials, password }),
  });
  const body = await response.json().catch(() => null);
  const accessToken: unknown = body?.access_token;
  const refreshToken: unknown = body?.refresh_token;
  if (
    !response.ok ||
    typeof accessToken !== "string" ||
    typeof refreshToken !== "string"
  ) {
    throw new AuthRequestError(
      body?.msg ?? body?.message ?? "Email or password is incorrect",
      response.status,
    );
  }
  return { accessToken, refreshToken } satisfies AuthSession;
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshRequest) return refreshRequest;
  const refreshToken = window.sessionStorage.getItem("fleetflow_refresh_token");
  if (!refreshToken) return null;

  refreshRequest = (async () => {
    const { url, anonKey } = getSupabaseConfig();
    const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    const body = await response.json().catch(() => null);
    const newAccessToken: unknown = body?.access_token;
    const newRefreshToken: unknown = body?.refresh_token;
    if (
      !response.ok ||
      typeof newAccessToken !== "string" ||
      typeof newRefreshToken !== "string"
    ) {
      clearSession();
      return null;
    }
    storeSession(newAccessToken, newRefreshToken);
    return newAccessToken;
  })().finally(() => {
    refreshRequest = null;
  });

  return refreshRequest;
}

export async function requestPasswordReset(email: string, redirectTo: string) {
  const { url, anonKey } = getSupabaseConfig();
  const endpoint = new URL(`${url}/auth/v1/recover`);
  endpoint.searchParams.set("redirect_to", redirectTo);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) {
    throw new AuthRequestError("Password reset email could not be sent", response.status);
  }
}

export async function getCurrentUser(accessToken: string): Promise<AuthenticatedUser> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
  const endpoint = `${apiUrl.replace(/\/$/, "")}/api/v1/auth/me`;
  let token = accessToken;
  let response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      token = refreshedToken;
      response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
  if (!response.ok) {
    throw new AuthRequestError("Could not verify your account", response.status);
  }
  return (await response.json()) as AuthenticatedUser;
}

export async function changePassword(accessToken: string, newPassword: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
  const endpoint = `${apiUrl.replace(/\/$/, "")}/api/v1/auth/change-password`;
  const makeRequest = (token: string) =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ new_password: newPassword }),
    });
  let response = await makeRequest(accessToken);
  if (response.status === 401) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) response = await makeRequest(refreshedToken);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new AuthRequestError(
      body?.error?.message ?? body?.detail ?? "Password could not be changed",
      response.status,
    );
  }
}

export async function signOut() {
  const token =
    typeof window === "undefined"
      ? null
      : window.sessionStorage.getItem("fleetflow_access_token");
  try {
    if (token) {
      const { url, anonKey } = getSupabaseConfig();
      const response = await fetch(`${url}/auth/v1/logout`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new AuthRequestError("Server session could not be revoked", response.status);
      }
    }
  } finally {
    clearSession();
  }
}
