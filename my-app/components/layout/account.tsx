"use client";

import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { clearAuth } from "@/lib/client";

export function adminInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";
}

export function LogoutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log out of LINK Admin?"
      description="You'll need to sign in again to manage the platform."
      confirmLabel="Log out"
      destructive={false}
      onConfirm={() => {
        clearAuth();
        toast.success("Logged out");
      }}
    />
  );
}
