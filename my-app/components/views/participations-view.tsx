"use client";

import { useMemo, useState } from "react";
import { CalendarCheck2, LogIn, LogOut } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { VisibilityBadge } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { authFetch, useFetch, useUserDirectory } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import type { ApiAdminParticipation, ApiErrorBody, ApiEventResponse, ApiPlaceResponse, ApiUserResponse, Visibility } from "@/lib/types";

interface Row {
  id: number;
  uuid: string;
  name: string;
  description: string;
  visibility: Visibility;
  eventDate: string;
}

interface AdminRow {
  id: number;
  eventId: string;
  userId: string;
  joinedAt: string;
}

function toRow(raw: ApiEventResponse, index: number): Row {
  let id = 0;
  for (const char of raw.uuid) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return {
    id: id || index + 1,
    uuid: raw.uuid,
    name: raw.name,
    description: raw.description,
    visibility: raw.visibility.toUpperCase() as Visibility,
    eventDate: raw.started_at,
  };
}

function toAdminRow(raw: ApiAdminParticipation, index: number): AdminRow {
  let id = 0;
  const key = `${raw.event_id}:${raw.user_id}`;
  for (const char of key) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return { id: id || index + 1, eventId: raw.event_id, userId: raw.user_id, joinedAt: raw.joined_at };
}

export function ParticipationsView() {
  const [placeUuid, setPlaceUuid] = useState<string | null>(null);
  const [scope, setScope] = useState<"participating" | "available">("participating");
  const [nonce, setNonce] = useState(0);

  const me = useFetch<ApiUserResponse>("/api/users/me");
  const isAdmin = me.data?.role === "admin";
  const placesFetch = useFetch<ApiPlaceResponse[]>(
    me.loading || isAdmin ? null : "/api/places",
  );
  const places = useMemo(() => {
    const seen = new Set<string>();
    return (placesFetch.data ?? []).filter((p) => {
      if (seen.has(p.uuid)) return false;
      seen.add(p.uuid);
      return true;
    });
  }, [placesFetch.data]);
  const activePlace = placeUuid ?? places[0]?.uuid ?? null;
  const eventsFetch = useFetch<ApiEventResponse[]>(
    isAdmin || !activePlace ? null : `/api/places/${activePlace}/events/${scope}`,
    nonce,
  );
  const adminFetch = useFetch<ApiAdminParticipation[]>(isAdmin ? "/api/admin/participations" : null, nonce);
  const eventNamesFetch = useFetch<ApiEventResponse[]>(isAdmin ? "/api/admin/events" : null);
  const directory = useUserDirectory();

  const act = async (id: string, action: "join" | "leave") => {
    const res = await authFetch(`/api/events/${id}/${action}`, { method: "POST" });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
      toast.error(body.message || body.error || `Request failed (${res.status})`);
      return;
    }
    toast.success(action === "join" ? "Joined event" : "Left event");
    setNonce((n) => n + 1);
  };

  const eventNames = useMemo(() => new Map((eventNamesFetch.data ?? []).map((e) => [e.uuid, e.name])), [eventNamesFetch.data]);
  const rows = useMemo(() => (eventsFetch.data ?? []).map(toRow), [eventsFetch.data]);
  const adminRows = useMemo(() => (adminFetch.data ?? []).map(toAdminRow), [adminFetch.data]);

  if (me.loading || (isAdmin ? adminFetch.loading || eventNamesFetch.loading || directory.loading : placesFetch.loading || eventsFetch.loading)) {
    return <PageSkeleton />;
  }

  if (isAdmin) {
    const columns: Column<AdminRow>[] = [
      { id: "event", header: "Event", sort: (r) => eventNames.get(r.eventId) ?? r.eventId, cell: (r) => <span className="font-medium">{eventNames.get(r.eventId) ?? r.eventId}</span> },
      { id: "user", header: "User", sort: (r) => directory.names.get(r.userId) ?? r.userId, cell: (r) => <span className="font-medium">{directory.names.get(r.userId) ?? r.userId}</span> },
      { id: "joined", header: "Joined at", sort: (r) => r.joinedAt, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.joinedAt)}</span> },
    ];
    return (
      <>
        <PageHeader title="Participations" description="Admin view: every participation row in the database." />
        {adminFetch.error || eventNamesFetch.error || directory.error ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {adminFetch.error || eventNamesFetch.error || directory.error}
          </p>
        ) : (
          <DataTable
            label="Participations"
            title="All participations"
            icon={CalendarCheck2}
            rows={adminRows}
            columns={columns}
            initialSort={{ id: "joined", dir: "desc" }}
            search={{ placeholder: "Search by event or user", text: (r) => `${eventNames.get(r.eventId) ?? r.eventId} ${directory.names.get(r.userId) ?? r.userId}` }}
            emptyTitle="No participations in the database"
          />
        )}
      </>
    );
  }

  const columns: Column<Row>[] = [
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
    { id: "date", header: "Date and time", sort: (e) => e.eventDate, cell: (e) => formatDateTime(e.eventDate) },
    { id: "visibility", header: "Visibility", sort: (e) => e.visibility, cell: (e) => <VisibilityBadge visibility={e.visibility} />, hideBelow: "sm" },
  ];

  return (
    <>
      <PageHeader title="Participations" description="Events you participate in, or available events you can join." />
      {placesFetch.error || eventsFetch.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {placesFetch.error || eventsFetch.error}
        </p>
      ) : (
        <DataTable
          label="Events"
          title={scope === "participating" ? "Events you participate in" : "Available events"}
          icon={CalendarCheck2}
          rows={rows}
          columns={columns}
          emptyTitle="No events in this scope for your account"
          initialSort={{ id: "date", dir: "desc" }}
          search={{ placeholder: "Search by name or description", text: (e) => `${e.name} ${e.description}` }}
          filters={
            <>
              <Select value={scope} onValueChange={(v) => setScope(v === "available" ? "available" : "participating")}>
                <SelectTrigger className="h-8 min-w-40" aria-label="Scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="participating">Participating</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                </SelectContent>
              </Select>
              <Select value={activePlace ?? ""} onValueChange={setPlaceUuid}>
                <SelectTrigger className="h-8 min-w-40" aria-label="Place">
                  <SelectValue placeholder="Select place" />
                </SelectTrigger>
                <SelectContent>
                  {places.map((p) => (
                    <SelectItem key={p.uuid} value={p.uuid}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          }
          rowActions={(e) => (
            <RowActions
              label={e.name}
              actions={
                scope === "participating"
                  ? [{ label: "Leave event", icon: LogOut, destructive: true, onSelect: () => void act(e.uuid, "leave") }]
                  : [{ label: "Join event", icon: LogIn, onSelect: () => void act(e.uuid, "join") }]
              }
            />
          )}
        />
      )}
    </>
  );
}
