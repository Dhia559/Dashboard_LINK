"use client";

import { useState } from "react";
import { toast } from "sonner";
import { EntitySelect } from "@/components/shared/entity-select";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { fromDateTimeInput, toDateTimeInput } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Event, Visibility } from "@/lib/types";
import { FormDialog } from "./form-dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: Event;
  defaults?: Partial<Pick<Event, "creatorId" | "placeId">>;
}

export function EventFormDialog(props: Props) {
  if (!props.open) return null;
  return <EventForm {...props} />;
}

function EventForm({ open, onOpenChange, event, defaults }: Props) {
  const { create, update } = useStore();
  const [name, setName] = useState(event?.name ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [creatorId, setCreatorId] = useState<number | null>(event?.creatorId ?? defaults?.creatorId ?? null);
  const [placeId, setPlaceId] = useState<number | null>(event?.placeId ?? defaults?.placeId ?? null);
  const [visibility, setVisibility] = useState<Visibility>(event?.visibility ?? "PUBLIC");
  const [requestEnabled, setRequestEnabled] = useState(event?.requestEnabled ?? true);
  const [date, setDate] = useState(event ? toDateTimeInput(event.eventDate) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Give the event a name.";
    if (!creatorId) e.creator = "Choose who created the event.";
    if (!date) e.date = "Choose a date and time.";
    setErrors(e);
    if (Object.keys(e).length) return false;

    const data = {
      name: name.trim(),
      description: description.trim(),
      creatorId: creatorId!,
      placeId,
      visibility,
      requestEnabled,
      eventDate: fromDateTimeInput(date),
    };
    if (event) {
      update("events", event.id, data);
      toast.success(`Saved changes to “${data.name}”`);
    } else {
      const created = create("events", { ...data, createdAt: new Date().toISOString() });
      // The creator always takes part in their own event.
      create("participations", {
        userId: created.creatorId,
        eventId: created.id,
        source: "CREATOR",
        attendance: "GOING",
        joinedAt: created.createdAt,
      });
      toast.success(`Created “${created.name}”`);
    }
    return true;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={event ? `Edit “${event.name}”` : "Create event"}
      submitLabel={event ? "Save changes" : "Create event"}
      onSubmit={submit}
      wide
    >
      <FormField id="event-name" label="Event name" error={errors.name}>
        <Input id="event-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} autoFocus />
      </FormField>
      <FormField id="event-description" label="Description">
        <Textarea id="event-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="event-creator" label="Creator" error={errors.creator}>
          <EntitySelect id="event-creator" kind="user" value={creatorId} onChange={setCreatorId} invalid={!!errors.creator} />
        </FormField>
        <FormField id="event-place" label="Place">
          <EntitySelect id="event-place" kind="place" value={placeId} onChange={setPlaceId} allowNone="No place set" />
        </FormField>
        <FormField id="event-date" label="Date and time" error={errors.date}>
          <Input id="event-date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.date} />
        </FormField>
        <FormField id="event-visibility" label="Visibility">
          <Select value={visibility} onValueChange={(v) => setVisibility(v as Visibility)}>
            <SelectTrigger id="event-visibility" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PUBLIC">Public: anyone can find it</SelectItem>
              <SelectItem value="PRIVATE">Private: invited people only</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>
      <label htmlFor="event-requests" className="flex items-center justify-between gap-4 rounded-lg border p-3">
        <span>
          <span className="block text-sm font-medium">Accept join requests</span>
          <span className="block text-xs text-muted-foreground">People who weren&apos;t invited can ask the creator to join.</span>
        </span>
        <Switch id="event-requests" checked={requestEnabled} onCheckedChange={setRequestEnabled} />
      </label>
    </FormDialog>
  );
}
