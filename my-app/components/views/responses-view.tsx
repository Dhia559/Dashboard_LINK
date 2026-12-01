"use client";

// Invitations and join requests share the same lifecycle
// (PENDING → ACCEPTED / DECLINED), so one view handles both.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Eye, Inbox, Mail, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { InvitationFormDialog, RequestFormDialog } from "@/components/forms/relation-forms";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, FilterSelect, RecordId, type Column } from "@/components/shared/data-table";
import { DetailSheet } from "@/components/shared/detail-sheet";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, fullName } from "@/lib/format";
import type { EventRequest, Invitation, ResponseStatus } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { useDomain } from "@/lib/use-domain";

type Kind = "invitations" | "requests";
type Item = Invitation | EventRequest;

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
];

const COPY: Record<Kind, { title: string; description: string; create: string; singular: string; search: string }> = {
  invitations: {
    title: "Invitations",
    description: "Invitations people send to bring friends to their events.",
    create: "Send invitation",
    singular: "invitation",
    search: "Search by person, event or ID",
  },
  requests: {
    title: "Requests",
    description: "People asking to join events that accept requests.",
    create: "Create request",
    singular: "request",
    search: "Search by person, event or ID",
  },
};

export function ResponsesView({ kind }: { kind: Kind }) {
  const data = useData();
  const { syncParticipation } = useDomain();
  const params = useSearchParams();
  const focus = params.get("focus") ? Number(params.get("focus")) : null;
  const [status, setStatus] = useState(params.get("status") ?? "ALL");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Item | undefined>();
  const [viewingId, setViewingId] = useState<number | null>(focus);
  const [toDelete, setToDelete] = useState<Item[]>([]);
  const copy = COPY[kind];

  const rows = useMemo<Item[]>(() => {
    if (!data) return [];
    const items: Item[] = kind === "invitations" ? data.db.invitations : data.db.requests;
    return items.filter((i) => (status === "ALL" || i.status === status) && (eventFilter === "ALL" || String(i.eventId) === eventFilter));
  }, [data, kind, status, eventFilter]);

  if (!data) return <PageSkeleton />;
  const { db, look, updateMany, remove } = data;

  const isInvitation = (i: Item): i is Invitation => "receiverId" in i;
  const personOf = (i: Item) => (isInvitation(i) ? i.receiverId : i.userId);
  const createdOf = (i: Item) => (isInvitation(i) ? i.createdAt : i.requestedAt);
  const all: Item[] = kind === "invitations" ? db.invitations : db.requests;
  const viewing = viewingId !== null ? all.find((i) => i.id === viewingId) : undefined;

  const answer = (items: Item[], next: ResponseStatus) => {
    const respondedAt = next === "PENDING" ? null : new Date().toISOString();
    updateMany(kind, items.map((i) => i.id), { status: next, respondedAt });
    items.forEach((i) => syncParticipation(personOf(i), i.eventId, kind === "invitations" ? "INVITATION" : "REQUEST", next));
    toast.success(`${items.length === 1 ? `${copy.singular[0].toUpperCase()}${copy.singular.slice(1)}` : `${items.length} ${kind}`} ${next.toLowerCase()}`);
  };
  const openEdit = (i: Item) => {
    setEditing(i);
    setFormOpen(true);
  };
  const eventCell = (i: Item) => {
    const ev = look.event(i.eventId);
    return ev ? (
      <Link href={`/events/${ev.id}`} onClick={(e) => e.stopPropagation()} className="font-medium hover:underline">
        {ev.name}
      </Link>
    ) : (
      <span className="text-muted-foreground italic">Deleted event</span>
    );
  };

  const columns: Column<Item>[] = [
    { id: "id", header: "ID", sort: (i) => i.id, cell: (i) => <RecordId id={i.id} />, hideBelow: "lg" },
    ...(kind === "invitations"
      ? ([
          { id: "sender", header: "Sender", sort: (i) => fullName(look.user((i as Invitation).senderId)), cell: (i) => <UserCell user={look.user((i as Invitation).senderId)} size="xs" />, hideBelow: "md" },
          { id: "receiver", header: "Receiver", sort: (i) => fullName(look.user((i as Invitation).receiverId)), cell: (i) => <UserCell user={look.user((i as Invitation).receiverId)} size="xs" /> },
        ] satisfies Column<Item>[])
      : ([
          { id: "user", header: "Requested by", sort: (i) => fullName(look.user((i as EventRequest).userId)), cell: (i) => <UserCell user={look.user((i as EventRequest).userId)} size="xs" /> },
        ] satisfies Column<Item>[])),
    { id: "event", header: "Event", sort: (i) => look.event(i.eventId)?.name ?? "", cell: eventCell, className: "max-w-64 truncate", hideBelow: "sm" },
    { id: "created", header: kind === "invitations" ? "Sent" : "Requested", sort: createdOf, cell: (i) => formatDate(createdOf(i)), hideBelow: "md" },
    { id: "responded", header: "Responded", sort: (i) => i.respondedAt ?? "", cell: (i) => <span className="text-muted-foreground">{formatDate(i.respondedAt)}</span>, hideBelow: "xl" },
    { id: "status", header: "Status", sort: (i) => i.status, cell: (i) => <StatusBadge status={i.status} /> },
  ];

  const eventsWithItems = db.events.filter((e) => all.some((i) => i.eventId === e.id));

  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            <Plus /> {copy.create}
          </Button>
        }
      />
      <DataTable
        label={copy.title}
        title={`All ${kind}`}
        icon={kind === "invitations" ? Mail : Inbox}
        rows={rows}
        columns={columns}
        highlightId={focus}
        initialSort={{ id: "created", dir: "desc" }}
        search={{
          placeholder: copy.search,
          text: (i) =>
            `${i.id} ${look.event(i.eventId)?.name ?? ""} ${fullName(look.user(personOf(i)))} ${isInvitation(i) ? fullName(look.user(i.senderId)) : ""}`,
        }}
        filters={
          <>
            <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
            <FilterSelect label="Event" value={eventFilter} onChange={setEventFilter} options={eventsWithItems.map((e) => ({ value: String(e.id), label: e.name }))} className="max-w-60" />
          </>
        }
        filtersActive={status !== "ALL" || eventFilter !== "ALL"}
        onResetFilters={() => {
          setStatus("ALL");
          setEventFilter("ALL");
        }}
        onRowClick={(i) => setViewingId(i.id)}
        bulkActions={(selected, clear) => (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                answer(selected, "ACCEPTED");
                clear();
              }}
            >
              <Check /> Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                answer(selected, "DECLINED");
                clear();
              }}
            >
              <X /> Decline
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setToDelete(selected)}>
              <Trash2 /> Delete
            </Button>
          </>
        )}
        rowActions={(i) => (
          <RowActions
            label={`${copy.singular} #${i.id}`}
            actions={[
              { label: "View details", icon: Eye, onSelect: () => setViewingId(i.id) },
              ...(i.status !== "ACCEPTED" ? [{ label: "Accept", icon: Check, onSelect: () => answer([i], "ACCEPTED") }] : []),
              ...(i.status !== "DECLINED" ? [{ label: "Decline", icon: X, onSelect: () => answer([i], "DECLINED") }] : []),
              { label: "Edit", icon: Pencil, onSelect: () => openEdit(i) },
              { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete([i]) },
            ]}
          />
        )}
      />

      <DetailSheet
        open={!!viewing}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing ? `${copy.singular[0].toUpperCase()}${copy.singular.slice(1)} #${viewing.id}` : ""}
        description={viewing ? look.event(viewing.eventId)?.name : undefined}
        footer={
          viewing && (
            <>
              <Button variant="destructive" onClick={() => setToDelete([viewing])}>
                <Trash2 /> Delete
              </Button>
              <Button variant="outline" onClick={() => openEdit(viewing)}>
                <Pencil /> Edit
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={viewing.status} />
              {viewing.status === "PENDING" && (
                <div className="ml-auto flex gap-2">
                  <Button size="sm" onClick={() => answer([viewing], "ACCEPTED")}>
                    <Check /> Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => answer([viewing], "DECLINED")}>
                    <X /> Decline
                  </Button>
                </div>
              )}
            </div>
            <DetailList
              className="sm:grid-cols-1"
              items={[
                ...(isInvitation(viewing)
                  ? [
                      { label: "Sender", value: <UserCell user={look.user(viewing.senderId)} secondary={look.user(viewing.senderId)?.email} /> },
                      { label: "Receiver", value: <UserCell user={look.user(viewing.receiverId)} secondary={look.user(viewing.receiverId)?.email} /> },
                    ]
                  : [{ label: "Requested by", value: <UserCell user={look.user(viewing.userId)} secondary={look.user(viewing.userId)?.email} /> }]),
                { label: "Event", value: eventCell(viewing) },
                { label: "Event date", value: formatDateTime(look.event(viewing.eventId)?.eventDate ?? null) },
                { label: kind === "invitations" ? "Sent" : "Requested", value: formatDateTime(createdOf(viewing)) },
                { label: "Responded", value: viewing.respondedAt ? formatDateTime(viewing.respondedAt) : "Not answered yet" },
              ]}
            />
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              Accepting adds the person to the event&apos;s participants. Declining removes a participation that came from this {copy.singular}.
            </p>
          </>
        )}
      </DetailSheet>

      {kind === "invitations" ? (
        <InvitationFormDialog open={formOpen} onOpenChange={setFormOpen} invitation={editing as Invitation | undefined} />
      ) : (
        <RequestFormDialog open={formOpen} onOpenChange={setFormOpen} request={editing as EventRequest | undefined} />
      )}

      <ConfirmDialog
        open={toDelete.length > 0}
        onOpenChange={(o) => !o && setToDelete([])}
        title={toDelete.length === 1 ? `Delete ${copy.singular} #${toDelete[0].id}?` : `Delete ${toDelete.length} ${kind}?`}
        description="Participation records stay as they are. This can't be undone."
        confirmLabel={toDelete.length === 1 ? `Delete ${copy.singular}` : `Delete ${toDelete.length} ${kind}`}
        onConfirm={() => {
          remove(kind, toDelete.map((i) => i.id));
          if (viewing && toDelete.some((i) => i.id === viewing.id)) setViewingId(null);
          toast.success(toDelete.length === 1 ? `Deleted ${copy.singular} #${toDelete[0].id}` : `Deleted ${toDelete.length} ${kind}`);
        }}
      />
    </>
  );
}
