"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { ApiAuthResponse, ApiErrorBody, ApiUserResponse } from "./types";

const TOKEN_KEY = "link:token";
const NAME_KEY = "link:name";
const EMAIL_KEY = "link:email";

export interface Auth {
  token: string | null;
  role: "admin" | "user" | null;
  isAdmin: boolean;
  name: string;
  email: string;
  version: number;
  ready: boolean;
}

const EMPTY: Auth = { token: null, role: null, isAdmin: false, name: "LINK user", email: "", version: 0, ready: false };
let current: Auth = EMPTY; // shared js object containing the current user's authentication information
//Every component that subscribes to this authentication state can be notified when it changes
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return current;
}

function decodeClaims(token: string): { role: string | null; exp: number | null } {
  try {
    const payload = token.split(".")[1];
    if (!payload) return { role: null, exp: null };
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const claims = JSON.parse(atob(padded)) as { role?: unknown; exp?: unknown };
    return {
      role: typeof claims.role === "string" ? claims.role : null,
      exp: typeof claims.exp === "number" ? claims.exp : null,
    };
  } catch {
    return { role: null, exp: null };
  }
}

function readAuth(): Auth {
  if (typeof window === "undefined") return EMPTY;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    current = { ...EMPTY, version: current.version, ready: true };
    return current;
  }
  const { role, exp } = decodeClaims(token);
  if (exp === null || exp * 1000 <= Date.now()) {
    return clearAuth();
  }
  current = {
    token,
    role: role === "admin" || role === "user" ? role : null,
    isAdmin: role === "admin",
    name: localStorage.getItem(NAME_KEY) || "LINK user",
    email: localStorage.getItem(EMAIL_KEY) || "",
    version: current.version + 1,
    ready: true,
  };
  return current;
}

if (typeof window !== "undefined") {
  readAuth();
  current = { ...current, ready: true };
  window.addEventListener("storage", () => {
    readAuth();
    notify();
  });
}

export function saveAuth(auth: ApiAuthResponse, email: string) {
  localStorage.setItem(TOKEN_KEY, auth.token);
  localStorage.setItem(NAME_KEY, auth.user.full_name);
  localStorage.setItem(EMAIL_KEY, email);
  readAuth();
  notify();
}

export function clearAuth(): Auth {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(NAME_KEY);
  localStorage.removeItem(EMAIL_KEY);
  current = { ...EMPTY, version: current.version + 1, ready: true };
  notify();
  return current;
}

export function getToken(): string | null {
  return getSnapshot().token;
}

export function useAuth() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);  // this how the components are subscribed to any change hapened to the current variable got by getSnapshot
}

function useAuthVersion() {
  return useSyncExternalStore(subscribe, () => current.version, () => 0);
}

export async function authFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`); // This is how the frontend provides the token to the backend
  const res = await fetch(path, { ...init, headers });
  if (token && res.status === 401) clearAuth();
  return res;
}

export function useFetch<T>(path: string | null, nonce = 0) {
  const authVersion = useAuthVersion();
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string }>({
    path: null,
    data: null,
    error: "",
  });

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    authFetch(path)
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
          throw new Error(body.message || body.error || `Request failed (${res.status})`);
        }
        return (await res.json()) as T;
      })
      .then((data) => {
        if (!cancelled) setState({ path, data, error: "" });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ path, data: null, error: err instanceof Error ? err.message : "Request failed" });
      });
    return () => {
      cancelled = true;
    };
  }, [path, nonce, authVersion]);

  return {
    data: state.path === path ? state.data : null,
    error: state.path === path ? state.error : "",
    loading: path !== null && state.path !== path,
  };
}

export function useFetchMany<T>(paths: string[], nonce = 0) {
  const authVersion = useAuthVersion();
  const key = paths.join("|");
  const [state, setState] = useState<{ key: string; data: T[]; error: string }>({
    key: "",
    data: [],
    error: "",
  });

  useEffect(() => {
    let cancelled = false;
    const currentPaths = key ? key.split("|") : [];

    Promise.all(
      currentPaths.map(async (path) => {
        const res = await authFetch(path);
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
          throw new Error(body.message || body.error || `Request failed (${res.status})`);
        }
        return (await res.json()) as T[];
      }),
    )
      .then((groups: T[][]) => {
        if (!cancelled) setState({ key, data: groups.flat(), error: "" });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ key, data: [], error: err instanceof Error ? err.message : "Request failed" });
      });

    return () => {
      cancelled = true;
    };
  }, [key, nonce, authVersion]);

  return {
    data: state.key === key ? state.data : [],
    error: state.key === key ? state.error : "",
    loading: state.key !== key,
  };
}

export const NAME_PREFIXES = "abcdefghijklmnopqrstuvwxyz0123456789".split("");

export function useUserDirectory() {
  const paths = NAME_PREFIXES.map((p) => `/api/users?name=${p}`);
  const result = useFetchMany<ApiUserResponse>(paths);
  const names = new Map<string, string>();
  for (const u of result.data) names.set(u.uuid, u.full_name);
  return { names, loading: result.loading, error: result.error };
}
