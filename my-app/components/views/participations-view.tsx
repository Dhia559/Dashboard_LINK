"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Pencil, Plus, Ticket, Trash2, UserX } from "lucide-react";
import { toast } from "sonner";
import { ParticipationFormDialog } from "@/components/forms/relation-forms";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { DetailSheet } from "@/components/shared/detail-sheet";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, fullName } from "@/lib/format";
import type { Attendance, Participation } from "@/lib/types";
import { useData } from "@/lib/use-data";

export function ParticipationsView() {
  const data = useData();
  const [attendance, setAttendance] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Participation | undefined>();
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<Participation[]>([]);

  const rows = useMemo(
    () => (data ? data.db.participations.filter((p) => (attendance === "ALL" || p.attendance === attendance) && (source === "ALL" || p.source === source)) : []),
    [data, attendance, source],
  );

  if (!data) return <PageSkeleton />;
  const { db, look, updateMany, remove } = data;
  const viewing = viewingId !== null ? db.participations.find((p) => p.id === viewingId) : undefined;

  const mark = (items: Participation[], next: Attendance) => {
    updateMany("participations", items.map((p) => p.id), { attendance: next });
    toast.success(`${items.length === 1 ? "Participation" : `${items.length} participations`} marked as ${next === "NO_SHOW" ? "no-show" : next.toLowerCase()}`);
  };
  const openEdit = (p: Participation) => {
    setEditing(p);
    setFormOpen(true);
  };

  const columns: Column<Participation>[] = [
    { id: "user", header: "Person", sort: (p) => fullName(look.user(p.userId)), cell: (p) => <UserCell user={look.user(p.userId)} />, className: "min-w-48" },
    {
      id: "event",
      header: "Event",
      sort: (p) => look.event(p.eventId)?.name ?? "",
      cell: (p) => {
        const ev = look.event(p.eventId);
        return ev ? (
          <Link href={`/events/${ev.id}`} onClick={(e) => e.stopPropagation()} className="font-medium hover:underline">
            {ev.name}
          </Link>
        ) : (
          <span className="text-muted-foreground italic">Deleted event</span>
        );
      },
    },
    { id: "date", header: "Event date", sort: (p) => look.event(p.eventId)?.eventDate ?? "", cell: (p) => formatDateTime(look.event(p.eventId)?.eventDate ?? null), hideBelow: "lg" },
    { id: "source", header: "Joined through", sort: (p) => p.source, cell: (p) => <StatusBadge status={p.source} />, hideBelow: "md" },
    { id: "joined", header: "Joined", sort: (p) => p.joinedAt, cell: (p) => <span className="text-muted-foreground">{formatDate(p.joinedAt)}</span>, hideBelow: "xl" },
    { id: "attendance", header: "Attendance", sort: (p) => p.attendance, cell: (p) => <StatusBadge status={p.attendance} /> },
  ];

  return (
    <>
      <PageHeader
        title="Participations"
        description="Who takes part in which event, how they got in, and whether they showed up."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            <Plus /> Add participant
          </Button>
        }
      />
      <DataTable
        label="Participations"
        title="All participation records"
        icon={Ticket}
        rows={rows}
        columns={columns}
        initialSort={{ id: "joined", dir: "desc" }}
        search={{ placeholder: "Search by person or event", text: (p) => `${fullName(look.user(p.userId))} ${look.event(p.eventId)?.name ?? ""} ${p.id}` }}
        filters={
          <>
            <FilterSelect
              label="Attendance"
              value={attendance}
              onChange={setAttendance}
              options={[
                { value: "GOING", label: "Going" },
                { value: "ATTENDED", label: "Attended" },
                { value: "NO_SHOW", label: "No-show" },
              ]}
            />
            <FilterSelect
              label="Joined through"
              value={source}
              onChange={setSource}
              options={[
                { value: "CREATOR", label: "Host" },
                { value: "INVITATION", label: "Invitation" },
                { value: "REQUEST", label: "Request" },
                { value: "ADMIN", label: "Added by admin" },
              ]}
            />
          </>
        }
        filtersActive={attendance !== "ALL" || source !== "ALL"}
        onResetFilters={() => {
          setAttendance("ALL");
          setSource("ALL");
        }}
        onRowClick={(p) => setViewingId(p.id)}
        bulkActions={(selected, clear) => (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                mark(selected, "ATTENDED");
                clear();
              }}
            >
              <CheckCircle2 /> Mark attended
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                mark(selected, "NO_SHOW");
                clear();
              }}
            >
              <UserX /> Mark no-show
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setToDelete(selected)}>
              <Trash2 /> Remove
            </Button>
          </>
        )}
        rowActions={(p) => (
          <RowActions
            label={`participation #${p.id}`}
            actions={[
              { label: "View details", icon: Eye, onSelect: () => setViewingId(p.id) },
              { label: "Edit", icon: Pencil, onSelect: () => openEdit(p) },
              { label: "Mark attended", icon: CheckCircle2, onSelect: () => mark([p], "ATTENDED") },
              { label: "Mark no-show", icon: UserX, onSelect: () => mark([p], "NO_SHOW") },
              { label: "Remove from event", icon: Trash2, destructive: true, onSelect: () => setToDelete([p]) },
            ]}
          />
        )}
      />

      <DetailSheet
        open={!!viewing}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing ? `Participation #${viewing.id}` : ""}
        description={viewing ? `${fullName(look.user(viewing.userId))} at ${look.event(viewing.eventId)?.name ?? "a deleted event"}` : undefined}
        footer={
          viewing && (
            <>
              <Button variant="destructive" onClick={() => setToDelete([viewing])}>
                <Trash2 /> Remove
              </Button>
              <Button variant="outline" onClick={() => openEdit(viewing)}>
                <Pencil /> Edit
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <DetailList
            className="sm:grid-cols-1"
            items={[
              { label: "Person", value: <UserCell user={look.user(viewing.userId)} secondary={look.user(viewing.userId)?.email} /> },
              { label: "Event", value: look.event(viewing.eventId)?.name ?? "Deleted event" },
              { label: "Event date", value: formatDateTime(look.event(viewing.eventId)?.eventDate ?? null) },
              { label: "Joined through", value: <StatusBadge status={viewing.source} /> },
              { label: "Joined", value: formatDateTime(viewing.joinedAt) },
              { label: "Attendance", value: <StatusBadge status={viewing.attendance} /> },
            ]}
          />
        )}
      </DetailSheet>

      <ParticipationFormDialog open={formOpen} onOpenChange={setFormOpen} participation={editing} />
      <ConfirmDialog
        open={toDelete.length > 0}
        onOpenChange={(o) => !o && setToDelete([])}
        title={toDelete.length === 1 ? "Remove this participant?" : `Remove ${toDelete.length} participants?`}
        description="They will no longer be listed as taking part in the event. This can't be undone."
        confirmLabel={toDelete.length === 1 ? "Remove participant" : `Remove ${toDelete.length} participants`}
        onConfirm={() => {
          remove("participations", toDelete.map((p) => p.id));
          if (viewing && toDelete.some((p) => p.id === viewing.id)) setViewingId(null);
          toast.success(toDelete.length === 1 ? "Participant removed" : `${toDelete.length} participants removed`);
        }}
      />
    </>
  );
}
