"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, Handshake, Mail, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EventFormDialog } from "@/components/forms/event-form";
import { PlaceFormDialog } from "@/components/forms/place-form";
import {
  FriendshipFormDialog,
  InvitationFormDialog,
  ParticipationFormDialog,
  RequestFormDialog,
} from "@/components/forms/relation-forms";
import { UserFormDialog } from "@/components/forms/user-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { PlaceThumb } from "@/components/shared/place-thumb";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton, RecordNotFound } from "@/components/shared/states";
import { StatusBadge, VisibilityBadge } from "@/components/shared/status-badge";
import { UserAvatar, UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { age, coordinates, formatDate, formatDateTime, fullName } from "@/lib/format";
import { deletionImpact } from "@/lib/store";
import type { CollectionName, Event, EventRequest, Friendship, Invitation, Participation, Place } from "@/lib/types";
import { useData } from "@/lib/use-data";

type DialogState =
  | { kind: "user" }
  | { kind: "friendship"; item?: Friendship }
  | { kind: "place"; item?: Place }
  | { kind: "event"; item?: Event }
  | { kind: "invitation"; item?: Invitation }
  | { kind: "request"; item?: EventRequest }
  | { kind: "participation"; item?: Participation }
  | null;

type DeleteState = { name: CollectionName; id: number; title: string } | null;

export function UserDetailView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const data = useData();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<DeleteState>(null);
  const [deleteUser, setDeleteUser] = useState(false);

  if (!data) return <PageSkeleton />;
  const { db, look, now, remove } = data;
  const user = look.user(Number(id));
  if (!user) return <RecordNotFound what="user" backHref="/users" backLabel="Users" />;

  const friendships = db.friendships.filter((f) => f.user1Id === user.id || f.user2Id === user.id);
  const friendsCount = friendships.filter((f) => f.status === "ACCEPTED").length;
  const places = db.places.filter((p) => p.ownerId === user.id);
  const events = db.events.filter((e) => e.creatorId === user.id);
  const sent = db.invitations.filter((i) => i.senderId === user.id);
  const received = db.invitations.filter((i) => i.receiverId === user.id);
  const participations = db.participations.filter((p) => p.userId === user.id);
  const requests = db.requests.filter((r) => r.userId === user.id);

  const close = (open: boolean) => !open && setDialog(null);
  // Row menu shared by every tab: edit opens the matching form, delete asks first.
  function actions<T extends { id: number }>(kind: NonNullable<DialogState>["kind"], name: CollectionName, title: (r: T) => string) {
    return function RowMenu(row: T) {
      return (
        <RowActions
          label={title(row)}
          actions={[
            { label: "Edit", icon: Pencil, onSelect: () => setDialog({ kind, item: row } as DialogState) },
            { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete({ name, id: row.id, title: title(row) }) },
          ]}
        />
      );
    };
  }
  const eventLink = (eventId: number) => {
    const ev = look.event(eventId);
    return ev ? (
      <Link href={`/events/${ev.id}`} onClick={(e) => e.stopPropagation()} className="font-medium hover:underline">
        {ev.name}
      </Link>
    ) : (
      <span className="text-muted-foreground italic">Deleted event</span>
    );
  };

  const friendshipColumns: Column<Friendship>[] = [
    {
      id: "friend",
      header: "Person",
      sort: (f) => fullName(look.user(f.user1Id === user.id ? f.user2Id : f.user1Id)),
      cell: (f) => <UserCell user={look.user(f.user1Id === user.id ? f.user2Id : f.user1Id)} />,
    },
    { id: "requester", header: "Requested by", cell: (f) => (f.requesterId === user.id ? `${user.firstName} (this user)` : fullName(look.user(f.requesterId))), hideBelow: "md" },
    { id: "created", header: "Created", sort: (f) => f.createdAt, cell: (f) => formatDate(f.createdAt), hideBelow: "sm" },
    { id: "responded", header: "Responded", cell: (f) => formatDate(f.respondedAt), hideBelow: "lg" },
    { id: "status", header: "Status", sort: (f) => f.status, cell: (f) => <StatusBadge status={f.status} /> },
  ];

  const placeColumns: Column<Place>[] = [
    {
      id: "name",
      header: "Place",
      sort: (p) => p.name,
      cell: (p) => (
        <Link href={`/places?focus=${p.id}`} className="flex items-center gap-3 hover:underline" onClick={(e) => e.stopPropagation()}>
          <PlaceThumb place={p} className="size-8" />
          <span className="font-medium">{p.name}</span>
        </Link>
      ),
    },
    { id: "coords", header: "Coordinates", cell: (p) => <span className="text-muted-foreground tabular-nums">{coordinates(p.latitude, p.longitude)}</span>, hideBelow: "md" },
    { id: "events", header: "Events", cell: (p) => db.events.filter((e) => e.placeId === p.id).length, hideBelow: "sm" },
    { id: "created", header: "Created", sort: (p) => p.createdAt, cell: (p) => formatDate(p.createdAt), hideBelow: "lg" },
  ];

  const eventColumns: Column<Event>[] = [
    { id: "name", header: "Event", sort: (e) => e.name, cell: (e) => eventLink(e.id) },
    { id: "date", header: "Date", sort: (e) => e.eventDate, cell: (e) => formatDateTime(e.eventDate), hideBelow: "sm" },
    { id: "place", header: "Place", cell: (e) => look.place(e.placeId)?.name ?? "No place set", hideBelow: "lg" },
    { id: "visibility", header: "Visibility", cell: (e) => <VisibilityBadge visibility={e.visibility} /> },
  ];

  const invitationColumns = (direction: "sent" | "received"): Column<Invitation>[] => [
    { id: "event", header: "Event", cell: (i) => eventLink(i.eventId) },
    {
      id: "person",
      header: direction === "sent" ? "Sent to" : "From",
      cell: (i) => <UserCell user={look.user(direction === "sent" ? i.receiverId : i.senderId)} size="xs" />,
      hideBelow: "sm",
    },
    { id: "created", header: "Sent", sort: (i) => i.createdAt, cell: (i) => formatDate(i.createdAt), hideBelow: "md" },
    { id: "status", header: "Status", cell: (i) => <StatusBadge status={i.status} /> },
  ];

  const participationColumns: Column<Participation>[] = [
    { id: "event", header: "Event", cell: (p) => eventLink(p.eventId) },
    { id: "date", header: "Event date", sort: (p) => look.event(p.eventId)?.eventDate ?? "", cell: (p) => formatDateTime(look.event(p.eventId)?.eventDate ?? null), hideBelow: "md" },
    { id: "source", header: "Joined through", cell: (p) => <StatusBadge status={p.source} />, hideBelow: "sm" },
    { id: "attendance", header: "Attendance", cell: (p) => <StatusBadge status={p.attendance} /> },
  ];

  const requestColumns: Column<EventRequest>[] = [
    { id: "event", header: "Event", cell: (r) => eventLink(r.eventId) },
    { id: "requested", header: "Requested", sort: (r) => r.requestedAt, cell: (r) => formatDate(r.requestedAt), hideBelow: "sm" },
    { id: "responded", header: "Responded", cell: (r) => formatDate(r.respondedAt), hideBelow: "md" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  const tabs = [
    { value: "friends", label: "Friends", count: friendships.length },
    { value: "places", label: "Places", count: places.length },
    { value: "events", label: "Events", count: events.length },
    { value: "invitations", label: "Invitations", count: sent.length + received.length },
    { value: "participation", label: "Participation", count: participations.length },
    { value: "requests", label: "Requests", count: requests.length },
  ];


  return (
    <>
      <PageHeader
        back={{ href: "/users", label: "Users" }}
        title={fullName(user)}
        actions={
          <>
            <Button variant="outline" onClick={() => setDialog({ kind: "user" })}>
              <Pencil /> Edit user
            </Button>
            <Button variant="destructive" onClick={() => setDeleteUser(true)}>
              <Trash2 /> Delete
            </Button>
          </>
        }
      />

      <section className="mb-6 grid gap-6 rounded-xl border bg-card p-5 md:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-4 md:flex-col md:items-start">
          <UserAvatar user={user} size="xl" />
          <StatusBadge status={user.status} />
        </div>
        <div className="space-y-5">
          <DetailList
            className="lg:grid-cols-3"
            items={[
              { label: "Email", value: user.email },
              { label: "User ID", value: <span className="tabular-nums">{user.id}</span> },
              { label: "Gender", value: user.gender === "FEMALE" ? "Female" : "Male" },
              { label: "Birth date", value: `${formatDate(user.birthDate)} (${age(user.birthDate, now)} years)` },
              { label: "Member since", value: formatDateTime(user.createdAt) },
              { label: "Password", value: <span className="text-muted-foreground">Managed by the user. Never shown here.</span> },
            ]}
          />
          <ul className="flex flex-wrap gap-2 border-t pt-4 text-sm">
            {[
              { icon: Handshake, label: `${friendsCount} ${friendsCount === 1 ? "friend" : "friends"}` },
              { icon: MapPin, label: `${places.length} ${places.length === 1 ? "place" : "places"}` },
              { icon: CalendarDays, label: `${events.length} events created` },
              { icon: Mail, label: `${received.filter((i) => i.status === "PENDING").length} invitations to answer` },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-muted-foreground">
                <Icon className="size-3.5" aria-hidden="true" />
                <span className="text-foreground">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Tabs defaultValue="friends">
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <TabsList>
            {tabs.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
                <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{t.count}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="friends" className="mt-4">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "friendship" })}>
              <Plus /> Add friendship
            </Button>}
            label="Friendships"
            rows={friendships}
            columns={friendshipColumns}
            pageSize={5}
            initialSort={{ id: "created", dir: "desc" }}
            emptyTitle="No friendships yet"
            rowActions={actions<Friendship>("friendship", "friendships", (f) => `friendship #${f.id}`)}
          />
        </TabsContent>

        <TabsContent value="places" className="mt-4">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "place" })}>
              <Plus /> Add place
            </Button>} label="Places" rows={places} columns={placeColumns} pageSize={5} emptyTitle="No places created" rowActions={actions<Place>("place", "places", (p) => p.name)} />
        </TabsContent>

        <TabsContent value="events" className="mt-4">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "event" })}>
              <Plus /> Create event
            </Button>}
            label="Events"
            rows={events}
            columns={eventColumns}
            pageSize={5}
            initialSort={{ id: "date", dir: "desc" }}
            emptyTitle="No events created"
            onRowClick={(e) => router.push(`/events/${e.id}`)}
            rowActions={actions<Event>("event", "events", (e) => e.name)}
          />
        </TabsContent>

        <TabsContent value="invitations" className="mt-4 space-y-6">
          <div>
            <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "invitation" })}>
                <Plus /> Send invitation
              </Button>} label="Invitations received" rows={received} columns={invitationColumns("received")} pageSize={5} emptyTitle="No invitations received" rowActions={actions<Invitation>("invitation", "invitations", (i) => `invitation #${i.id}`)} />
          </div>
          <div>
            <DataTable label="Invitations sent" rows={sent} columns={invitationColumns("sent")} pageSize={5} emptyTitle="No invitations sent" rowActions={actions<Invitation>("invitation", "invitations", (i) => `invitation #${i.id}`)} />
          </div>
        </TabsContent>

        <TabsContent value="participation" className="mt-4">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "participation" })}>
              <Plus /> Add to event
            </Button>} label="Participation" rows={participations} columns={participationColumns} pageSize={5} emptyTitle="Not taking part in any event" rowActions={actions<Participation>("participation", "participations", (p) => `participation #${p.id}`)} />
        </TabsContent>

        <TabsContent value="requests" className="mt-4">
          <DataTable headerActions={<Button size="sm" variant="outline" onClick={() => setDialog({ kind: "request" })}>
              <Plus /> Create request
            </Button>} label="Requests" rows={requests} columns={requestColumns} pageSize={5} emptyTitle="No join requests" rowActions={actions<EventRequest>("request", "requests", (r) => `request #${r.id}`)} />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <UserFormDialog open={dialog?.kind === "user"} onOpenChange={close} user={user} />
      <FriendshipFormDialog open={dialog?.kind === "friendship"} onOpenChange={close} friendship={dialog?.kind === "friendship" ? dialog.item : undefined} defaults={{ user1Id: user.id }} />
      <PlaceFormDialog open={dialog?.kind === "place"} onOpenChange={close} place={dialog?.kind === "place" ? dialog.item : undefined} />
      <EventFormDialog open={dialog?.kind === "event"} onOpenChange={close} event={dialog?.kind === "event" ? dialog.item : undefined} defaults={{ creatorId: user.id }} />
      <InvitationFormDialog open={dialog?.kind === "invitation"} onOpenChange={close} invitation={dialog?.kind === "invitation" ? dialog.item : undefined} />
      <RequestFormDialog open={dialog?.kind === "request"} onOpenChange={close} request={dialog?.kind === "request" ? dialog.item : undefined} />
      <ParticipationFormDialog open={dialog?.kind === "participation"} onOpenChange={close} participation={dialog?.kind === "participation" ? dialog.item : undefined} />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete ${toDelete?.title}?`}
        description="This can't be undone."
        impact={toDelete ? deletionImpact(db, toDelete.name, [toDelete.id]) : []}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!toDelete) return;
          remove(toDelete.name, [toDelete.id]);
          toast.success(`Deleted ${toDelete.title}`);
        }}
      />
      <ConfirmDialog
        open={deleteUser}
        onOpenChange={setDeleteUser}
        title={`Delete ${fullName(user)}?`}
        description="Their account is removed from LINK. This can't be undone."
        impact={deletionImpact(db, "users", [user.id])}
        confirmLabel="Delete user"
        onConfirm={() => {
          const name = fullName(user);
          router.push("/users");
          remove("users", [user.id]);
          toast.success(`Deleted ${name}`);
        }}
      />
    </>
  );
}

