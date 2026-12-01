"use client";

import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useStore } from "@/lib/store";

export function adminInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Confirmation before the (mock) logout. */
export function LogoutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { setSession } = useStore();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log out of LINK Admin?"
      description="You'll need to sign in again to manage the platform. Your data changes stay saved in this browser."
      confirmLabel="Log out"
      destructive={false}
      onConfirm={() => {
        setSession({ signedIn: false });
        toast.success("Logged out");
      }}
    />
  );
}

/** Downloads the whole local database as JSON. */
export function exportDatabase(db: unknown) {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `link-admin-data-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
