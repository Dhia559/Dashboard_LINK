"use client";

import { useMemo, useState } from "react";
import { Inbox } from "lucide-react";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { useFetch, useUserDirectory } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import type { ApiEventRequestResponse, ApiEventResponse } from "@/lib/types";

interface AdminRow {
  id: number;
  uuid: string;
  type: string;
  status: string;
  sentAt: string;
  eventId: string;
  senderId: string;
  receiverId: string;
}

function hashUuid(value: string, index: number) {
  let id = 0;
  for (const char of value) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return id || index + 1;
}

function toAdminRow(raw: ApiEventRequestResponse, index: number): AdminRow {
  return {
    id: hashUuid(raw.uuid, index),
    uuid: raw.uuid,
    type: raw.type.toUpperCase(),
    status: raw.status.toUpperCase(),
    sentAt: raw.sent_at,
    eventId: raw.event_id,
    senderId: raw.sender_id,
    receiverId: raw.receiver_id,
  };
}

export function RequestsView() {
  const [statusFilter, setStatusFilter] = useState("ALL");

  const adminFetch = useFetch<ApiEventRequestResponse[]>("/api/admin/event-requests");
  const eventNamesFetch = useFetch<ApiEventResponse[]>("/api/admin/events");
  const directory = useUserDirectory();

  const eventNames = useMemo(() => new Map((eventNamesFetch.data ?? []).map((e) => [e.uuid, e.name])), [eventNamesFetch.data]);
  const rows = useMemo(
    () => (adminFetch.data ?? []).map(toAdminRow).filter((r) => statusFilter === "ALL" || r.status === statusFilter),
    [adminFetch.data, statusFilter],
  );

  const columns: Column<AdminRow>[] = [
    { id: "from", header: "From", sort: (r) => directory.names.get(r.senderId) ?? r.senderId, cell: (r) => <span className="font-medium">{directory.names.get(r.senderId) ?? r.senderId}</span> },
    { id: "to", header: "To", sort: (r) => directory.names.get(r.receiverId) ?? r.receiverId, cell: (r) => <span className="font-medium">{directory.names.get(r.receiverId) ?? r.receiverId}</span> },
    { id: "event", header: "Event", sort: (r) => eventNames.get(r.eventId) ?? r.eventId, cell: (r) => <span className="font-medium">{eventNames.get(r.eventId) ?? r.eventId}</span> },
    { id: "type", header: "Type", sort: (r) => r.type, cell: (r) => <StatusBadge status={r.type} /> },
    { id: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} />, hideBelow: "sm" },
    { id: "sent", header: "Sent", sort: (r) => r.sentAt, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.sentAt)}</span>, hideBelow: "lg" },
  ];

  if (adminFetch.loading || eventNamesFetch.loading || directory.loading) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Event requests" description="Every event request row in the database." />
      {adminFetch.error || eventNamesFetch.error || directory.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {adminFetch.error || eventNamesFetch.error || directory.error}
        </p>
      ) : (
        <DataTable
          label="Event requests"
          title="All event requests"
          icon={Inbox}
          rows={rows}
          columns={columns}
          initialSort={{ id: "sent", dir: "desc" }}
          search={{ placeholder: "Search by person, event or status", text: (r) => `${directory.names.get(r.senderId) ?? r.senderId} ${directory.names.get(r.receiverId) ?? r.receiverId} ${eventNames.get(r.eventId) ?? r.eventId} ${r.status}` }}
          filters={
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "PENDING", label: "Pending" },
                { value: "ACCEPTED", label: "Accepted" },
                { value: "REJECTED", label: "Rejected" },
                { value: "CANCELLED", label: "Canceled" },
              ]}
            />
          }
          filtersActive={statusFilter !== "ALL"}
          onResetFilters={() => setStatusFilter("ALL")}
        />
      )}
    </>
  );
}
