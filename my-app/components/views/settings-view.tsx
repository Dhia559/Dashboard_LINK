"use client";

import { useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { ThemePicker } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useData } from "@/lib/use-data";

function Panel({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b py-8 first:pt-0 last:border-b-0 md:grid-cols-[minmax(0,280px)_1fr]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

function ProfileForm({ name: initialName, email: initialEmail, onSave }: { name: string; email: string; onSave: (name: string, email: string) => void }) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="max-w-md space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Enter your name.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter an email like name@example.com.");
        setError(null);
        onSave(name.trim(), email.trim());
      }}
    >
      <FormField id="admin-name" label="Display name">
        <Input id="admin-name" value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField id="admin-email" label="Email" error={error ?? undefined}>
        <Input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </FormField>
      <Button type="submit">Save profile</Button>
    </form>
  );
}

export function SettingsView() {
  const data = useData();
  const [confirmReset, setConfirmReset] = useState(false);
  if (!data) return <PageSkeleton />;
  const { db, session, setSession, resetData } = data;

  const counts = [
    ["Users", db.users.length],
    ["Friendships", db.friendships.length],
    ["Events", db.events.length],
    ["Places", db.places.length],
    ["Invitations", db.invitations.length],
    ["Requests", db.requests.length],
    ["Participations", db.participations.length],
  ] as const;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `link-admin-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Data exported");
  };

  return (
    <>
      <PageHeader title="Settings" description="Your admin profile and the prototype's local data." />
      <div className="rounded-xl border bg-card px-5 py-8 sm:px-8">
        <Panel title="Admin profile" description="Shown in the sidebar. Stored in this browser only.">
          <ProfileForm
            name={session.admin.name}
            email={session.admin.email}
            onSave={(name, email) => {
              setSession({ admin: { name, email } });
              toast.success("Profile saved");
            }}
          />
        </Panel>
        <Panel title="Appearance" description="Choose light or dark, or follow your device's setting.">
          <ThemePicker />
        </Panel>
        <Panel
          title="Prototype data"
          description="Everything you create, edit or delete is saved in this browser's local storage. There's no server yet."
        >
          <dl className="grid max-w-xl grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
            {counts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportJson}>
              <Download /> Export as JSON
            </Button>
            <Button variant="destructive" onClick={() => setConfirmReset(true)}>
              <RotateCcw /> Reset demo data
            </Button>
          </div>
        </Panel>
      </div>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset all demo data?"
        description="Your changes are discarded and a fresh set of mock users, friendships and events is generated for today."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetData();
          toast.success("Demo data reset");
        }}
      />
    </>
  );
}
