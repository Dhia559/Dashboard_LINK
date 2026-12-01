"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ExternalLink, Eye, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PlaceFormDialog } from "@/components/forms/place-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DetailSheet, SheetSection } from "@/components/shared/detail-sheet";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { PlaceThumb } from "@/components/shared/place-thumb";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { VisibilityBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, fullName } from "@/lib/format";
import type { Place } from "@/lib/types";
import { useData } from "@/lib/use-data";

export function PlacesView() {
  const data = useData();
  const params = useSearchParams();
  const focus = params.get("focus") ? Number(params.get("focus")) : null;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Place | undefined>();
  const [viewingId, setViewingId] = useState<number | null>(focus);
  const [toDelete, setToDelete] = useState<Place[]>([]);

  if (!data) return <PageSkeleton />;
  const { db, look, remove } = data;
  const eventsAt = (id: number) => db.events.filter((e) => e.placeId === id);
  const viewing = viewingId !== null ? db.places.find((p) => p.id === viewingId) : undefined;
  const openEdit = (p: Place) => {
    setEditing(p);
    setFormOpen(true);
  };

  const columns: Column<Place>[] = [
    {
      id: "name",
      header: "Place",
      sort: (p) => p.name,
      className: "min-w-64 max-w-96",
      cell: (p) => (
        <span className="flex items-center gap-3">
          <PlaceThumb place={p} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-medium">{p.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{p.description || "No description"}</span>
          </span>
        </span>
      ),
    },
    { id: "owner", header: "Owner", sort: (p) => fullName(look.user(p.ownerId)), cell: (p) => <UserCell user={look.user(p.ownerId)} size="xs" />, hideBelow: "md" },
    { id: "lat", header: "Latitude", sort: (p) => p.latitude, cell: (p) => <span className="tabular-nums">{p.latitude.toFixed(4)}</span>, hideBelow: "lg" },
    { id: "lng", header: "Longitude", sort: (p) => p.longitude, cell: (p) => <span className="tabular-nums">{p.longitude.toFixed(4)}</span>, hideBelow: "lg" },
    { id: "events", header: "Events", sort: (p) => eventsAt(p.id).length, cell: (p) => <span className="tabular-nums">{eventsAt(p.id).length}</span>, hideBelow: "sm" },
    { id: "created", header: "Added", sort: (p) => p.createdAt, cell: (p) => <span className="text-muted-foreground">{formatDate(p.createdAt)}</span>, hideBelow: "xl" },
  ];

  return (
    <>
      <PageHeader
        title="Places"
        description="Spots people saved on LINK, where events happen."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            <Plus /> Create place
          </Button>
        }
      />
      <DataTable
        label="Places"
        title="All places"
        icon={MapPin}
        rows={db.places}
        columns={columns}
        highlightId={focus}
        initialSort={{ id: "name", dir: "asc" }}
        search={{ placeholder: "Search by name, owner or ID", text: (p) => `${p.name} ${fullName(look.user(p.ownerId))} ${p.id}` }}
        onRowClick={(p) => setViewingId(p.id)}
        bulkActions={(selected) => (
          <Button size="sm" variant="destructive" onClick={() => setToDelete(selected)}>
            <Trash2 /> Delete
          </Button>
        )}
        rowActions={(p) => (
          <RowActions
            label={p.name}
            actions={[
              { label: "View details", icon: Eye, onSelect: () => setViewingId(p.id) },
              { label: "Edit", icon: Pencil, onSelect: () => openEdit(p) },
              { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete([p]) },
            ]}
          />
        )}
      />

      <DetailSheet
        open={!!viewing}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing?.name ?? ""}
        description={viewing ? `Place #${viewing.id}` : undefined}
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
            <PlaceThumb place={viewing} className="h-44 w-full" />
            <p className="text-sm leading-relaxed">{viewing.description || "No description."}</p>
            <DetailList
              items={[
                { label: "Owner", value: <UserCell user={look.user(viewing.ownerId)} size="xs" /> },
                { label: "Added", value: formatDateTime(viewing.createdAt) },
                { label: "Latitude", value: <span className="tabular-nums">{viewing.latitude}</span> },
                { label: "Longitude", value: <span className="tabular-nums">{viewing.longitude}</span> },
              ]}
            />
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://www.openstreetmap.org/?mlat=${viewing.latitude}&mlon=${viewing.longitude}#map=16/${viewing.latitude}/${viewing.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink /> Open in OpenStreetMap
              </a>
            </Button>
            <SheetSection title={`Events here (${eventsAt(viewing.id).length})`}>
              {eventsAt(viewing.id).length === 0 ? (
                <p className="text-sm text-muted-foreground">No events use this place yet.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {eventsAt(viewing.id).map((e) => (
                    <li key={e.id}>
                      <Link href={`/events/${e.id}`} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted/60">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{e.name}</span>
                          <span className="block text-xs text-muted-foreground">{formatDateTime(e.eventDate)}</span>
                        </span>
                        <VisibilityBadge visibility={e.visibility} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SheetSection>
          </>
        )}
      </DetailSheet>

      <PlaceFormDialog open={formOpen} onOpenChange={setFormOpen} place={editing} />
      <ConfirmDialog
        open={toDelete.length > 0}
        onOpenChange={(o) => !o && setToDelete([])}
        title={toDelete.length === 1 ? `Delete ${toDelete[0].name}?` : `Delete ${toDelete.length} places?`}
        description={
          toDelete.reduce((n, p) => n + eventsAt(p.id).length, 0) > 0
            ? "Events at this place are kept, without a place set. This can't be undone."
            : "This can't be undone."
        }
        confirmLabel={toDelete.length === 1 ? "Delete place" : `Delete ${toDelete.length} places`}
        onConfirm={() => {
          remove("places", toDelete.map((p) => p.id));
          if (viewing && toDelete.some((p) => p.id === viewing.id)) setViewingId(null);
          toast.success(toDelete.length === 1 ? `Deleted ${toDelete[0].name}` : `Deleted ${toDelete.length} places`);
        }}
      />
    </>
  );
}
