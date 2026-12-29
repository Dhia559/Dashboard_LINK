"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearAuth, saveAuth, useAuth } from "@/lib/client";
import type { ApiAuthResponse, ApiErrorBody } from "@/lib/types";
import { Header } from "./Header";
import { LinkMark } from "./Logo";
import { Sidebar } from "./Sidebar";

function SignedOut() {
  const { token, name } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (token) {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-5 rounded-xl border bg-card p-6">
          <LinkMark className="size-9 text-orange" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Admin access required</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {name} is signed in with a user account. This dashboard is for admins only.
            </p>
          </div>
          <Button className="w-full" onClick={clearAuth}>Sign out</Button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-5 rounded-xl border bg-card p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const res = await fetch("/api/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password }),
            });
            if (!res.ok) {
              const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
              throw new Error(body.message || body.error || `Sign in failed (${res.status})`);
            }
            const auth = (await res.json()) as ApiAuthResponse;
            if (auth.user.role !== "admin") {
              throw new Error("Admin access required for this dashboard.");
            }
            saveAuth(auth, email);
            toast.success("Signed in");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Sign in failed");
          } finally {
            setBusy(false);
          }
        }}
      >
        <LinkMark className="size-9 text-orange" />
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Sign in to LINK Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">Use your LINK account.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signin-email">Email</Label>
          <Input id="signin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signin-password">Password</Label>
          <Input
            id="signin-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </main>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isAdmin, ready } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <div aria-hidden={ready && !isAdmin} className="flex min-h-svh gap-2 p-2">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <Sidebar collapsed={collapsed} />
        <div className="min-w-0 flex-1 rounded-xl border bg-background">
          <Header onToggleSidebar={() => setCollapsed((c) => !c)} />
          <main id="main" className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
      {ready && !isAdmin && (
        <div className="fixed inset-0 z-50 bg-background">
          <SignedOut />
        </div>
      )}
    </>
  );
}
