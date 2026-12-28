"use client";

import { useEffect, useMemo, useState } from "react";
import type { ApiAuthResponse, ApiErrorBody, ApiUserResponse } from "./types";

const TOKEN_KEY = "link:token";
const NAME_KEY = "link:name";
const EMAIL_KEY = "link:email";

function tokenExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const claims = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof claims.exp === "number" ? claims.exp : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  const exp = tokenExpiry(token);
  return exp === null || exp * 1000 <= Date.now();
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  if (isTokenExpired(token)) {
    if (token) clearAuth();
    return null;
  }
  return token;
}

export function getProfile() {
  if (typeof window === "undefined") return { name: "LINK user", email: "" };
  return { name: localStorage.getItem(NAME_KEY) || "LINK user", email: localStorage.getItem(EMAIL_KEY) || "" };
}

export function saveAuth(auth: ApiAuthResponse, email: string) {
  localStorage.setItem(TOKEN_KEY, auth.token);
  localStorage.setItem(NAME_KEY, auth.user.full_name);
  localStorage.setItem(EMAIL_KEY, email);
  window.dispatchEvent(new Event("link:auth"));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(NAME_KEY);
  localStorage.removeItem(EMAIL_KEY);
  window.dispatchEvent(new Event("link:auth"));
}

export async function authFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(path, { ...init, headers });
  if (token && res.status === 401) clearAuth();
  return res;
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const read = () => {
      setToken(getToken());
      setReady(true);
    };
    read();
    window.addEventListener("link:auth", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("link:auth", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return { token, ready };
}

function useAuthVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener("link:auth", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("link:auth", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);
  return version;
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
  const paths = useMemo(() => NAME_PREFIXES.map((p) => `/api/users?name=${p}`), []);
  const result = useFetchMany<ApiUserResponse>(paths);
  const names = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of result.data) map.set(u.uuid, u.full_name);
    return map;
  }, [result.data]);
  return { names, loading: result.loading, error: result.error };
}
