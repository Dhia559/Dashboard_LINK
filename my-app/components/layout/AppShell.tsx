"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { Header } from "./Header";
import { LinkMark } from "./Logo";
import { Sidebar } from "./Sidebar";

/** Mock sign-in screen shown after "Log out". */
function SignedOut() {
  const { session, setSession } = useStore();
  const [email, setEmail] = useState(session.admin.email);

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-5 rounded-xl border bg-card p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setSession({ signedIn: true, admin: { ...session.admin, email } });
          toast.success("Signed in");
        }}
      >
        <LinkMark className="size-9" />
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Sign in to LINK Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">This prototype accepts any password.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signin-email">Email</Label>
          <Input id="signin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signin-password">Password</Label>
          <Input id="signin-password" type="password" required autoComplete="current-password" />
        </div>
        <Button type="submit" size="lg" className="w-full">
          Sign in
        </Button>
      </form>
    </main>
  );
}

/**
 * Two inset panels on a black shell: the sidebar and the page.
 * The sidebar collapses to icons on desktop and becomes a sheet on mobile.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { session } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  if (!session.signedIn) return <SignedOut />;

  return (
    <div className="flex min-h-svh gap-2 p-2">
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
  );
}
