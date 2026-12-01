"use client";

import { useState } from "react";
import { toast } from "sonner";
import { EntitySelect } from "@/components/shared/entity-select";
import { FormField } from "@/components/shared/form-field";
import { ImageUpload } from "@/components/shared/image-upload";
import { PlaceThumb } from "@/components/shared/place-thumb";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import type { Place } from "@/lib/types";
import { FormDialog } from "./form-dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  place?: Place;
}

export function PlaceFormDialog(props: Props) {
  if (!props.open) return null;
  return <PlaceForm {...props} />;
}

function PlaceForm({ open, onOpenChange, place }: Props) {
  const { create, update } = useStore();
  const [name, setName] = useState(place?.name ?? "");
  const [description, setDescription] = useState(place?.description ?? "");
  const [ownerId, setOwnerId] = useState<number | null>(place?.ownerId ?? null);
  const [lat, setLat] = useState(place ? String(place.latitude) : "");
  const [lng, setLng] = useState(place ? String(place.longitude) : "");
  const [picture, setPicture] = useState<string | null>(place?.picture ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (!name.trim()) e.name = "Give the place a name.";
    if (!ownerId) e.owner = "Choose who owns this place.";
    if (lat === "" || Number.isNaN(latitude) || latitude < -90 || latitude > 90) e.lat = "Latitude must be between -90 and 90.";
    if (lng === "" || Number.isNaN(longitude) || longitude < -180 || longitude > 180) e.lng = "Longitude must be between -180 and 180.";
    setErrors(e);
    if (Object.keys(e).length) return false;

    const data = { name: name.trim(), description: description.trim(), ownerId: ownerId!, latitude, longitude, picture };
    if (place) {
      update("places", place.id, data);
      toast.success(`Saved changes to ${data.name}`);
    } else {
      create("places", { ...data, createdAt: new Date().toISOString() });
      toast.success(`Created ${data.name}`);
    }
    return true;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={place ? `Edit ${place.name}` : "Create place"}
      submitLabel={place ? "Save changes" : "Create place"}
      onSubmit={submit}
    >
      <FormField id="place-picture" label="Picture">
        <ImageUpload
          id="place-picture"
          value={picture}
          onChange={setPicture}
          maxSize={480}
          preview={<PlaceThumb place={{ id: place?.id ?? 0, name: name || "New place", picture }} className="size-16" />}
        />
      </FormField>
      <FormField id="place-name" label="Name" error={errors.name}>
        <Input id="place-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} autoFocus />
      </FormField>
      <FormField id="place-owner" label="Owner" error={errors.owner}>
        <EntitySelect id="place-owner" kind="user" value={ownerId} onChange={setOwnerId} invalid={!!errors.owner} />
      </FormField>
      <FormField id="place-description" label="Description">
        <Textarea id="place-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="place-lat" label="Latitude" error={errors.lat} hint="e.g. 36.8697">
          <Input id="place-lat" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} aria-invalid={!!errors.lat} />
        </FormField>
        <FormField id="place-lng" label="Longitude" error={errors.lng} hint="e.g. 10.3486">
          <Input id="place-lng" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} aria-invalid={!!errors.lng} />
        </FormField>
      </div>
    </FormDialog>
  );
}
