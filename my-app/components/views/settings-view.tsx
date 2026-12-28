"use client";

import { PageHeader } from "@/components/shared/page-header";
import { ThemePicker } from "@/components/layout/ThemeToggle";
import { useAuth } from "@/lib/client";

export function SettingsView() {
  const { name, email, role } = useAuth();

  return (
    <>
      <PageHeader title="Settings" description="Your account and appearance." />
      <div className="space-y-6 rounded-xl border bg-card p-6">
        <section>
          <h2 className="font-semibold">Account</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{name}</dd></div>
            <div><dt className="text-muted-foreground">Email</dt><dd className="font-medium">{email}</dd></div>
            <div><dt className="text-muted-foreground">Role</dt><dd className="font-medium">{role}</dd></div>
          </dl>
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
