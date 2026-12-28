"use client";

import { useMemo, useState } from "react";
import { Check, Inbox, X } from "lucide-react";
import { toast } from "sonner";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { authFetch, useFetch, useUserDirectory } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import type { ApiErrorBody, ApiEventRequestResponse, ApiEventResponse, ApiPendingRequestDTO, ApiUserResponse } from "@/lib/types";

interface UserRow extends ApiPendingRequestDTO {
  id: number;
}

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

function toRow(raw: ApiPendingRequestDTO, index: number): UserRow {
  return { ...raw, id: hashUuid(raw.event_request_id, index) };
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
  const [direction, setDirection] = useState<"received" | "sent">("received");
  const [type, setType] = useState("join");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [nonce, setNonce] = useState(0);

  const me = useFetch<ApiUserResponse>("/api/users/me");
  const isAdmin = me.data?.role === "admin";
  const userFetch = useFetch<ApiPendingRequestDTO[]>(
    isAdmin ? null : `/api/event-requests/${direction}?type=${type}`,
    nonce,
  );
  const adminFetch = useFetch<ApiEventRequestResponse[]>(isAdmin ? "/api/admin/event-requests" : null, nonce);
  const eventNamesFetch = useFetch<ApiEventResponse[]>(isAdmin ? "/api/admin/events" : null);
  const directory = useUserDirectory();

  const act = async (id: string, action: "accept" | "reject" | "cancel") => {
    const res = await authFetch(`/api/event-requests/${id}/${action}`, { method: "POST" });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
      toast.error(body.message || body.error || `Request failed (${res.status})`);
      return;
    }
    toast.success(`Request ${action === "cancel" ? "canceled" : action === "accept" ? "accepted" : "rejected"}`);
    setNonce((n) => n + 1);
  };

  const eventNames = useMemo(() => new Map((eventNamesFetch.data ?? []).map((e) => [e.uuid, e.name])), [eventNamesFetch.data]);
  const rows = useMemo(() => (userFetch.data ?? []).map(toRow), [userFetch.data]);
  const adminRows = useMemo(
    () => (adminFetch.data ?? []).map(toAdminRow).filter((r) => statusFilter === "ALL" || r.status === statusFilter),
    [adminFetch.data, statusFilter],
  );

  if (me.loading || (isAdmin ? adminFetch.loading || eventNamesFetch.loading || directory.loading : userFetch.loading)) {
    return <PageSkeleton />;
  }

  if (isAdmin) {
    const columns: Column<AdminRow>[] = [
      { id: "from", header: "From", sort: (r) => directory.names.get(r.senderId) ?? r.senderId, cell: (r) => <span className="font-medium">{directory.names.get(r.senderId) ?? r.senderId}</span> },
      { id: "to", header: "To", sort: (r) => directory.names.get(r.receiverId) ?? r.receiverId, cell: (r) => <span className="font-medium">{directory.names.get(r.receiverId) ?? r.receiverId}</span> },
      { id: "event", header: "Event", sort: (r) => eventNames.get(r.eventId) ?? r.eventId, cell: (r) => <span className="font-medium">{eventNames.get(r.eventId) ?? r.eventId}</span> },
      { id: "type", header: "Type", sort: (r) => r.type, cell: (r) => <StatusBadge status={r.type} /> },
      { id: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} />, hideBelow: "sm" },
      { id: "sent", header: "Sent", sort: (r) => r.sentAt, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.sentAt)}</span>, hideBelow: "lg" },
    ];
    return (
      <>
        <PageHeader title="Event requests" description="Admin view: every event request row in the database." />
        {adminFetch.error || eventNamesFetch.error || directory.error ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {adminFetch.error || eventNamesFetch.error || directory.error}
          </p>
        ) : (
          <DataTable
            label="Event requests"
            title="All event requests"
            icon={Inbox}
            rows={adminRows}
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

  const columns: Column<UserRow>[] = [
    { id: "user", header: direction === "received" ? "From" : "To", sort: (r) => r.user_name, cell: (r) => <span className="font-medium">{r.user_name}</span> },
    { id: "event", header: "Event", sort: (r) => r.event_name, cell: (r) => <span className="font-medium">{r.event_name}</span> },
    { id: "type", header: "Type", sort: (r) => r.type, cell: (r) => <StatusBadge status={r.type.toUpperCase()} /> },
    { id: "sent", header: "Sent", sort: (r) => r.sent_at, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.sent_at)}</span> },
  ];

  return (
    <>
      <PageHeader title="Event requests" description="Pending event requests you received or sent on LINK." />
      {userFetch.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{userFetch.error}</p>
      ) : (
        <DataTable
          label="Event requests"
          title={direction === "received" ? "Received" : "Sent"}
          icon={Inbox}
          rows={rows}
          columns={columns}
          initialSort={{ id: "sent", dir: "desc" }}
          search={{ placeholder: "Search by person or event", text: (r) => `${r.user_name} ${r.event_name}` }}
          filters={
            <>
              <Select value={direction} onValueChange={(v) => setDirection(v === "sent" ? "sent" : "received")}>
                <SelectTrigger className="h-8 min-w-32" aria-label="Direction">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                </SelectContent>
              </Select>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="h-8 min-w-32" aria-label="Type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="join">Join</SelectItem>
                  <SelectItem value="invitation">Invitation</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
          rowActions={(r) => (
            <RowActions
              label={`${r.event_name} — ${r.user_name}`}
              actions={
                direction === "received"
                  ? [
                      { label: "Accept", icon: Check, onSelect: () => void act(r.event_request_id, "accept") },
                      { label: "Reject", icon: X, destructive: true, onSelect: () => void act(r.event_request_id, "reject") },
                    ]
                  : [{ label: "Cancel", icon: X, destructive: true, onSelect: () => void act(r.event_request_id, "cancel") }]
              }
            />
          )}
        />
      )}
    </>
  );
}
