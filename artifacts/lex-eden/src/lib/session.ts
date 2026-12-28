import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";

declare global {
  interface Window {
    __API_BASE__?: string;
  }
}

// Hosting replaces the placeholder in index.html. Anywhere else it is left
// as it is and the API is on the same address as the page.
const rawBase = window.__API_BASE__ ?? "";
const apiBase = rawBase.startsWith("__PORT_") ? "" : rawBase.replace(/\/+$/, "");

const KEY = "lex-eden-session";
let token: string | null = null;
try {
  token = sessionStorage.getItem(KEY);
} catch {
  // Storage is blocked in some previews; the token then lives in memory only.
}

export const getToken = () => token;

export function setToken(value: string | null) {
  token = value;
  try {
    if (value) sessionStorage.setItem(KEY, value);
    else sessionStorage.removeItem(KEY);
  } catch {}
}

setBaseUrl(apiBase || null);
setAuthTokenGetter(getToken);

export type AppUser = {
  id: number;
  email: string;
  name: string;
  role: "admin" | "staff";
  isActive: boolean;
  mustChangePassword: boolean;
};

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`${apiBase}/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { "content-type": "application/json" }),
      ...(token && { "x-session-token": token }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RequestError(data?.error ?? "Something went wrong. Try again.", response.status);
  }
  return data as T;
}
