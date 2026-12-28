"use client";

import { useMemo } from "react";
import { CalendarCheck2 } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { useFetch, useUserDirectory } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import type { ApiAdminParticipation, ApiEventResponse } from "@/lib/types";

interface AdminRow {
  id: number;
  eventId: string;
  userId: string;
  joinedAt: string;
}

function toAdminRow(raw: ApiAdminParticipation, index: number): AdminRow {
  let id = 0;
  const key = `${raw.event_id}:${raw.user_id}`;
  for (const char of key) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return { id: id || index + 1, eventId: raw.event_id, userId: raw.user_id, joinedAt: raw.joined_at };
}

export function ParticipationsView() {
  const adminFetch = useFetch<ApiAdminParticipation[]>("/api/admin/participations");
  const eventNamesFetch = useFetch<ApiEventResponse[]>("/api/admin/events");
  const directory = useUserDirectory();

  const eventNames = useMemo(() => new Map((eventNamesFetch.data ?? []).map((e) => [e.uuid, e.name])), [eventNamesFetch.data]);
  const rows = useMemo(() => (adminFetch.data ?? []).map(toAdminRow), [adminFetch.data]);

  const columns: Column<AdminRow>[] = [
    { id: "event", header: "Event", sort: (r) => eventNames.get(r.eventId) ?? r.eventId, cell: (r) => <span className="font-medium">{eventNames.get(r.eventId) ?? r.eventId}</span> },
    { id: "user", header: "User", sort: (r) => directory.names.get(r.userId) ?? r.userId, cell: (r) => <span className="font-medium">{directory.names.get(r.userId) ?? r.userId}</span> },
    { id: "joined", header: "Joined at", sort: (r) => r.joinedAt, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.joinedAt)}</span> },
  ];

  if (adminFetch.loading || eventNamesFetch.loading || directory.loading) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Participations" description="Every participation row in the database." />
      {adminFetch.error || eventNamesFetch.error || directory.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {adminFetch.error || eventNamesFetch.error || directory.error}
        </p>
      ) : (
        <DataTable
          label="Participations"
          title="All participations"
          icon={CalendarCheck2}
          rows={rows}
          columns={columns}
          initialSort={{ id: "joined", dir: "desc" }}
          search={{ placeholder: "Search by event or user", text: (r) => `${eventNames.get(r.eventId) ?? r.eventId} ${directory.names.get(r.userId) ?? r.userId}` }}
          emptyTitle="No participations in the database"
        />
      )}
    </>
  );
}
