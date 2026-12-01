"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { ImageUpload } from "@/components/shared/image-upload";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { age, fullName } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { AccountStatus, Gender, User } from "@/lib/types";
import { FormDialog } from "./form-dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User;
  onCreated?: (user: User) => void;
}

type Draft = Omit<User, "id" | "createdAt">;

const EMPTY: Draft = {
  firstName: "",
  lastName: "",
  email: "",
  birthDate: "",
  gender: "FEMALE",
  profilePicture: null,
  status: "ACTIVE",
};

/** Create or edit a user. password_hash is never part of this form. */
export function UserFormDialog(props: Props) {
  if (!props.open) return null;
  return <UserForm {...props} />;
}

function UserForm({ open, onOpenChange, user, onCreated }: Props) {
  const { db, create, update } = useStore();
  const [draft, setDraft] = useState<Draft>(user ? { ...user } : EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const validate = () => {
    const e: typeof errors = {};
    if (!draft.firstName.trim()) e.firstName = "Enter a first name.";
    if (!draft.lastName.trim()) e.lastName = "Enter a last name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) e.email = "Enter an email like name@example.com.";
    else if (db?.users.some((u) => u.email.toLowerCase() === draft.email.toLowerCase() && u.id !== user?.id))
      e.email = "Another account already uses this email.";
    if (!draft.birthDate) e.birthDate = "Enter a birth date.";
    else if (age(draft.birthDate) < 13) e.birthDate = "Users must be at least 13 years old.";
    else if (age(draft.birthDate) > 110) e.birthDate = "Check the year — that's over 110 years ago.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return false;
    const clean = { ...draft, firstName: draft.firstName.trim(), lastName: draft.lastName.trim(), email: draft.email.trim() };
    if (user) {
      update("users", user.id, clean);
      toast.success(`Saved changes to ${fullName(clean)}`);
    } else {
      const created = create("users", { ...clean, createdAt: new Date().toISOString() });
      toast.success(`Created ${fullName(created)}`);
      onCreated?.(created);
    }
    return true;
  };

  const previewUser = { ...(user ?? { id: 0, createdAt: "" }), ...draft } as User;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={user ? `Edit ${fullName(user)}` : "Create user"}
      description={user ? "Changes apply immediately in the app." : "The person can set their password from the app's welcome email."}
      submitLabel={user ? "Save changes" : "Create user"}
      onSubmit={submit}
    >
      <FormField id="user-picture" label="Profile picture">
        <ImageUpload
          id="user-picture"
          value={draft.profilePicture}
          onChange={(v) => set("profilePicture", v)}
          preview={<UserAvatar user={previewUser.firstName ? previewUser : undefined} size="lg" />}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="user-first" label="First name" error={errors.firstName}>
          <Input id="user-first" value={draft.firstName} onChange={(e) => set("firstName", e.target.value)} aria-invalid={!!errors.firstName} autoFocus />
        </FormField>
        <FormField id="user-last" label="Last name" error={errors.lastName}>
          <Input id="user-last" value={draft.lastName} onChange={(e) => set("lastName", e.target.value)} aria-invalid={!!errors.lastName} />
        </FormField>
      </div>
      <FormField id="user-email" label="Email" error={errors.email}>
        <Input id="user-email" type="email" value={draft.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="user-birth" label="Birth date" error={errors.birthDate}>
          <Input id="user-birth" type="date" value={draft.birthDate} onChange={(e) => set("birthDate", e.target.value)} aria-invalid={!!errors.birthDate} />
        </FormField>
        <FormField id="user-gender" label="Gender">
          <Select value={draft.gender} onValueChange={(v) => set("gender", v as Gender)}>
            <SelectTrigger id="user-gender" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="FEMALE">Female</SelectItem>
              <SelectItem value="MALE">Male</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
        <FormField id="user-status" label="Account status">
          <Select value={draft.status} onValueChange={(v) => set("status", v as AccountStatus)}>
            <SelectTrigger id="user-status" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="UNVERIFIED">Unverified</SelectItem>
              <SelectItem value="SUSPENDED">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>
    </FormDialog>
  );
}
