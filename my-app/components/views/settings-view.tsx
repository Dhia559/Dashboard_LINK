"use client";

import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { ThemePicker } from "@/components/layout/ThemeToggle";
import { useFetch } from "@/lib/client";
import type { ApiUserResponse } from "@/lib/types";

export function SettingsView() {
  const me = useFetch<ApiUserResponse>("/api/users/me");

  if (me.loading) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Settings" description="Your account and appearance." />
      <div className="space-y-6 rounded-xl border bg-card p-6">
        <section>
          <h2 className="font-semibold">Account</h2>
          {me.error ? (
            <p className="mt-2 text-sm text-destructive">{me.error}</p>
          ) : me.data ? (
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{me.data.full_name}</dd></div>
              <div><dt className="text-muted-foreground">Role</dt><dd className="font-medium">{me.data.role}</dd></div>
              <div><dt className="text-muted-foreground">Gender</dt><dd className="font-medium">{me.data.gender}</dd></div>
              <div><dt className="text-muted-foreground">Birthdate</dt><dd className="font-medium">{me.data.birthdate}</dd></div>
            </dl>
          ) : null}
        </section>
        <section>
          <h2 className="font-semibold">Appearance</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose light or dark, or follow your device.</p>
          <div className="mt-3">
            <ThemePicker />
          </div>
        </section>
      </div>
    </>
  );
}
