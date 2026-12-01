"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Globe, Lock, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { EventFormDialog } from "@/components/forms/event-form";
import { InvitationFormDialog, ParticipationFormDialog, RequestFormDialog } from "@/components/forms/relation-forms";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { PlaceThumb } from "@/components/shared/place-thumb";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton, RecordNotFound } from "@/components/shared/states";
import { StatusBadge, VisibilityBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { coordinates, formatDate, formatDateTime, fullName, relativeTime } from "@/lib/format";
import { deletionImpact } from "@/lib/store";
import type { CollectionName, EventRequest, Invitation, Participation, ResponseStatus } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { useDomain } from "@/lib/use-domain";

type DialogState =
  | { kind: "event" }
  | { kind: "invitation"; item?: Invitation }
  | { kind: "request"; item?: EventRequest }
  | { kind: "participation"; item?: Participation }
  | null;

export function EventDetailView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const data = useData();
  const { syncParticipation } = useDomain();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<{ name: CollectionName; id: number; title: string } | null>(null);
  const [deleteEvent, setDeleteEvent] = useState(false);

  if (!data) return <PageSkeleton />;
  const { db, look, now, update, remove } = data;
  const event = look.event(Number(id));
  if (!event) return <RecordNotFound what="event" backHref="/events" backLabel="Events" />;

  const creator = look.user(event.creatorId);
  const place = look.place(event.placeId);
  const participants = db.participations.filter((p) => p.eventId === event.id);
  const invitations = db.invitations.filter((i) => i.eventId === event.id);
  const requests = db.requests.filter((r) => r.eventId === event.id);
  const close = (open: boolean) => !open && setDialog(null);

  const answer = (kind: "invitations" | "requests", item: Invitation | EventRequest, status: ResponseStatus) => {
    update(kind, item.id, { status, respondedAt: new Date().toISOString() });
    const userId = "receiverId" in item ? item.receiverId : item.userId;
    syncParticipation(userId, event.id, kind === "invitations" ? "INVITATION" : "REQUEST", status);
    toast.success(`${kind === "invitations" ? "Invitation" : "Request"} ${status.toLowerCase()}`);
  };

  const participantColumns: Column<Participation>[] = [
    { id: "user", header: "Person", sort: (p) => fullName(look.user(p.userId)), cell: (p) => <UserCell user={look.user(p.userId)} secondary={look.user(p.userId)?.email} /> },
    { id: "source", header: "Joined through", sort: (p) => p.source, cell: (p) => <StatusBadge status={p.source} />, hideBelow: "sm" },
    { id: "joined", header: "Joined", sort: (p) => p.joinedAt, cell: (p) => formatDate(p.joinedAt), hideBelow: "md" },
    { id: "attendance", header: "Attendance", sort: (p) => p.attendance, cell: (p) => <StatusBadge status={p.attendance} /> },
  ];

  const invitationColumns: Column<Invitation>[] = [
    { id: "receiver", header: "Invited", sort: (i) => fullName(look.user(i.receiverId)), cell: (i) => <UserCell user={look.user(i.receiverId)} /> },
    { id: "sender", header: "Invited by", cell: (i) => fullName(look.user(i.senderId)), hideBelow: "md" },
    { id: "created", header: "Sent", sort: (i) => i.createdAt, cell: (i) => formatDate(i.createdAt), hideBelow: "sm" },
    { id: "status", header: "Status", sort: (i) => i.status, cell: (i) => <StatusBadge status={i.status} /> },
  ];

  const requestColumns: Column<EventRequest>[] = [
    { id: "user", header: "Asked to join", sort: (r) => fullName(look.user(r.userId)), cell: (r) => <UserCell user={look.user(r.userId)} /> },
    { id: "requested", header: "Requested", sort: (r) => r.requestedAt, cell: (r) => formatDate(r.requestedAt), hideBelow: "sm" },
    { id: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
  ];

  const responseActions = (kind: "invitations" | "requests", item: Invitation | EventRequest, label: string) => (
    <RowActions
      label={label}
      actions={[
        ...(item.status !== "ACCEPTED" ? [{ label: "Accept", icon: Check, onSelect: () => answer(kind, item, "ACCEPTED") }] : []),
        ...(item.status !== "DECLINED" ? [{ label: "Decline", icon: X, onSelect: () => answer(kind, item, "DECLINED") }] : []),
        {
          label: "Edit",
          icon: Pencil,
          onSelect: () =>
            setDialog(kind === "invitations" ? { kind: "invitation", item: item as Invitation } : { kind: "request", item: item as EventRequest }),
        },
        { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete({ name: kind, id: item.id, title: label }) },
      ]}
    />
  );

  const toggleVisibility = () => {
    const next = event.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC";
    update("events", event.id, { visibility: next });
    toast.success(`“${event.name}” is now ${next.toLowerCase()}`);
  };

  return (
    <>
      <PageHeader
        back={{ href: "/events", label: "Events" }}
        title={event.name}
        actions={
          <>
            <Button variant="outline" onClick={toggleVisibility}>
              {event.visibility === "PUBLIC" ? <Lock /> : <Globe />}
              {event.visibility === "PUBLIC" ? "Make private" : "Make public"}
            </Button>
            <Button variant="outline" onClick={() => setDialog({ kind: "event" })}>
              <Pencil /> Edit event
            </Button>
            <Button variant="destructive" onClick={() => setDeleteEvent(true)}>
              <Trash2 /> Delete
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <section className="space-y-5 rounded-xl border bg-card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <VisibilityBadge visibility={event.visibility} />
            <span className="inline-flex h-6 items-center rounded-full border px-2.5 text-xs text-muted-foreground">
              {event.requestEnabled ? "Accepts join requests" : "Join requests off"}
            </span>
            <span className="text-sm text-muted-foreground">{relativeTime(event.eventDate, now)}</span>
          </div>
          <p className="max-w-prose text-[15px] leading-relaxed">{event.description || "No description."}</p>
          <DetailList
            className="border-t pt-4"
            items={[
              { label: "Date and time", value: formatDateTime(event.eventDate) },
              { label: "Event ID", value: <span className="tabular-nums">{event.id}</span> },
              { label: "Created by", value: <UserCell user={creator} size="xs" /> },
              { label: "Created", value: formatDateTime(event.createdAt) },
            ]}
          />
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <MapPin className="size-4 text-primary" aria-hidden="true" /> Place
          </h2>
          {place ? (
            <Link href={`/places?focus=${place.id}`} className="group block rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <PlaceThumb place={place} className="h-32 w-full" />
              <p className="mt-3 font-medium group-hover:underline">{place.name}</p>
              <p className="text-xs text-muted-foreground tabular-nums">{coordinates(place.latitude, place.longitude)}</p>
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{place.description}</p>
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground">No place set. Edit the event to choose one.</p>
          )}
        </section>
      </div>

      <Tabs defaultValue="participants">
        <TabsList>
          <TabsTrigger value="participants">
            Participants <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{participants.length}</span>
          </TabsTrigger>
          <TabsTrigger value="invitations">
            Invitations <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{invitations.length}</span>
          </TabsTrigger>
          <TabsTrigger value="requests">
            Requests <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{requests.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="participants" className="mt-4 space-y-3">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "participation" })}>
              <Plus /> Add participant
            </Button>}
            label="Participants"
            rows={participants}
            columns={participantColumns}
            pageSize={10}
            emptyTitle="No one is taking part yet"
            rowActions={(p) => (
              <RowActions
                label={fullName(look.user(p.userId))}
                actions={[
                  { label: "Edit", icon: Pencil, onSelect: () => setDialog({ kind: "participation", item: p }) },
                  { label: "Remove from event", icon: Trash2, destructive: true, onSelect: () => setToDelete({ name: "participations", id: p.id, title: `${fullName(look.user(p.userId))}'s participation` }) },
                ]}
              />
            )}
          />
        </TabsContent>

        <TabsContent value="invitations" className="mt-4 space-y-3">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "invitation" })}>
              <Plus /> Send invitation
            </Button>}
            label="Invitations"
            rows={invitations}
            columns={invitationColumns}
            emptyTitle="No invitations sent for this event"
            rowActions={(i) => responseActions("invitations", i, `invitation #${i.id}`)}
          />
        </TabsContent>

        <TabsContent value="requests" className="mt-4 space-y-3">
          {!event.requestEnabled && (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
              This event doesn&apos;t accept join requests. Earlier requests are still listed below.
            </p>
          )}
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "request" })}>
              <Plus /> Create request
            </Button>}
            label="Requests"
            rows={requests}
            columns={requestColumns}
            emptyTitle="No join requests for this event"
            rowActions={(r) => responseActions("requests", r, `request #${r.id}`)}
          />
        </TabsContent>
      </Tabs>

      <EventFormDialog open={dialog?.kind === "event"} onOpenChange={close} event={event} />
      <InvitationFormDialog open={dialog?.kind === "invitation"} onOpenChange={close} invitation={dialog?.kind === "invitation" ? dialog.item : undefined} defaults={{ eventId: event.id, senderId: event.creatorId }} />
      <RequestFormDialog open={dialog?.kind === "request"} onOpenChange={close} request={dialog?.kind === "request" ? dialog.item : undefined} defaults={{ eventId: event.id }} />
      <ParticipationFormDialog open={dialog?.kind === "participation"} onOpenChange={close} participation={dialog?.kind === "participation" ? dialog.item : undefined} defaults={{ eventId: event.id }} />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete ${toDelete?.title}?`}
        description="This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (!toDelete) return;
          remove(toDelete.name, [toDelete.id]);
          toast.success(`Deleted ${toDelete.title}`);
        }}
      />
      <ConfirmDialog
        open={deleteEvent}
        onOpenChange={setDeleteEvent}
        title={`Delete “${event.name}”?`}
        description="Participants will no longer see it in the app. This can't be undone."
        impact={deletionImpact(db, "events", [event.id])}
        confirmLabel="Delete event"
        onConfirm={() => {
          const name = event.name;
          router.push("/events");
          remove("events", [event.id]);
          toast.success(`Deleted “${name}”`);
        }}
      />
    </>
  );
}
