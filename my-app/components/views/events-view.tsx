"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CalendarDays, Eye, Globe, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EventFormDialog } from "@/components/forms/event-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, FilterSelect, RecordId, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { VisibilityBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { formatDateTime, fullName, relativeTime } from "@/lib/format";
import { deletionImpact } from "@/lib/store";
import type { Event, Visibility } from "@/lib/types";
import { useData } from "@/lib/use-data";

export function EventsView() {
  const data = useData();
  const router = useRouter();
  const params = useSearchParams();
  const [visibility, setVisibility] = useState(params.get("visibility") ?? "ALL");
  const [timing, setTiming] = useState("ALL");
  const [requests, setRequests] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Event | undefined>();
  const [toDelete, setToDelete] = useState<Event[]>([]);

  const rows = useMemo(() => {
    if (!data) return [];
    const nowMs = data.now.getTime();
    return data.db.events.filter((e) => {
      if (visibility !== "ALL" && e.visibility !== visibility) return false;
      if (requests !== "ALL" && String(e.requestEnabled) !== requests) return false;
      if (timing === "UPCOMING" && Date.parse(e.eventDate) < nowMs) return false;
      if (timing === "PAST" && Date.parse(e.eventDate) >= nowMs) return false;
      return true;
    });
  }, [data, visibility, timing, requests]);

  if (!data) return <PageSkeleton />;
  const { db, look, now, updateMany, remove } = data;
  const participants = (id: number) => db.participations.filter((p) => p.eventId === id).length;

  const setVisibilityFor = (items: Event[], v: Visibility) => {
    updateMany("events", items.map((e) => e.id), { visibility: v });
    toast.success(`${items.length === 1 ? `“${items[0].name}” is` : `${items.length} events are`} now ${v.toLowerCase()}`);
  };

  const columns: Column<Event>[] = [
    { id: "id", header: "ID", sort: (e) => e.id, cell: (e) => <RecordId id={e.id} />, hideBelow: "lg" },
    {
      id: "name",
      header: "Event",
      sort: (e) => e.name,
      className: "min-w-60 max-w-80",
      cell: (e) => (
        <span className="block leading-tight">
          <span className="block truncate font-medium">{e.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{e.description || "No description"}</span>
        </span>
      ),
    },
    { id: "creator", header: "Creator", sort: (e) => fullName(look.user(e.creatorId)), cell: (e) => <UserCell user={look.user(e.creatorId)} size="xs" />, hideBelow: "md" },
    {
      id: "date",
      header: "Date and time",
      sort: (e) => e.eventDate,
      cell: (e) => (
        <span className="leading-tight">
          <span className="block whitespace-nowrap">{formatDateTime(e.eventDate)}</span>
          <span className="block text-xs text-muted-foreground">{relativeTime(e.eventDate, now)}</span>
        </span>
      ),
    },
    { id: "place", header: "Place", sort: (e) => look.place(e.placeId)?.name ?? "", cell: (e) => look.place(e.placeId)?.name ?? <span className="text-muted-foreground">No place set</span>, hideBelow: "xl" },
    { id: "visibility", header: "Visibility", sort: (e) => e.visibility, cell: (e) => <VisibilityBadge visibility={e.visibility} />, hideBelow: "sm" },
    { id: "requests", header: "Requests", sort: (e) => Number(e.requestEnabled), cell: (e) => (e.requestEnabled ? "Accepted" : <span className="text-muted-foreground">Off</span>), hideBelow: "xl" },
    { id: "participants", header: "Going", sort: (e) => participants(e.id), cell: (e) => <span className="tabular-nums">{participants(e.id)}</span>, hideBelow: "lg" },
  ];

  return (
    <>
      <PageHeader
        title="Events"
        description="Events people create on LINK, public or invitation-only."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            <Plus /> Create event
          </Button>
        }
      />
      <DataTable
        label="Events"
        title="All events"
        icon={CalendarDays}
        rows={rows}
        columns={columns}
        initialSort={{ id: "date", dir: "desc" }}
        search={{
          placeholder: "Search by name, creator or ID",
          text: (e) => `${e.name} ${fullName(look.user(e.creatorId))} ${e.id} ${look.place(e.placeId)?.name ?? ""}`,
        }}
        filters={
          <>
            <FilterSelect label="Visibility" value={visibility} onChange={setVisibility} options={[{ value: "PUBLIC", label: "Public" }, { value: "PRIVATE", label: "Private" }]} />
            <FilterSelect label="When" value={timing} onChange={setTiming} options={[{ value: "UPCOMING", label: "Upcoming" }, { value: "PAST", label: "Past" }]} />
            <FilterSelect label="Requests" value={requests} onChange={setRequests} options={[{ value: "true", label: "Accepted" }, { value: "false", label: "Off" }]} />
          </>
        }
        filtersActive={visibility !== "ALL" || timing !== "ALL" || requests !== "ALL"}
        onResetFilters={() => {
          setVisibility("ALL");
          setTiming("ALL");
          setRequests("ALL");
        }}
        onRowClick={(e) => router.push(`/events/${e.id}`)}
        bulkActions={(selected, clear) => (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setVisibilityFor(selected, "PUBLIC");
                clear();
              }}
            >
              <Globe /> Make public
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setVisibilityFor(selected, "PRIVATE");
                clear();
              }}
            >
              <Lock /> Make private
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setToDelete(selected)}>
              <Trash2 /> Delete
            </Button>
          </>
        )}
        rowActions={(e) => (
          <RowActions
            label={e.name}
            actions={[
              { label: "View event", icon: Eye, onSelect: () => router.push(`/events/${e.id}`) },
              {
                label: "Edit",
                icon: Pencil,
                onSelect: () => {
                  setEditing(e);
                  setFormOpen(true);
                },
              },
              e.visibility === "PUBLIC"
                ? { label: "Make private", icon: Lock, onSelect: () => setVisibilityFor([e], "PRIVATE") }
                : { label: "Make public", icon: Globe, onSelect: () => setVisibilityFor([e], "PUBLIC") },
              { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete([e]) },
            ]}
          />
        )}
      />

      <EventFormDialog open={formOpen} onOpenChange={setFormOpen} event={editing} />
      <ConfirmDialog
        open={toDelete.length > 0}
        onOpenChange={(o) => !o && setToDelete([])}
        title={toDelete.length === 1 ? `Delete “${toDelete[0].name}”?` : `Delete ${toDelete.length} events?`}
        description="Participants will no longer see it in the app. This can't be undone."
        impact={toDelete.length ? deletionImpact(db, "events", toDelete.map((e) => e.id)) : []}
        confirmLabel={toDelete.length === 1 ? "Delete event" : `Delete ${toDelete.length} events`}
        onConfirm={() => {
          remove("events", toDelete.map((e) => e.id));
          toast.success(toDelete.length === 1 ? `Deleted “${toDelete[0].name}”` : `Deleted ${toDelete.length} events`);
        }}
      />
    </>
  );
}
