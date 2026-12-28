"use client";

import { useState } from "react";
import { Clock, Handshake, Users } from "lucide-react";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { useFetch, useUserDirectory } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import type { ApiAdminFriendship } from "@/lib/types";

interface AdminFriendshipRow {
  id: number;
  uuid: string;
  userA: string;
  userB: string;
  senderId: string;
  sentAt: string;
  status: string;
}

function numericId(uuid: string, index: number) {
  let id = 0;
  for (const char of uuid) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return id || index + 1;
}

function toAdminFriendshipRow(raw: ApiAdminFriendship, index: number): AdminFriendshipRow {
  return {
    id: numericId(raw.uuid, index),
    uuid: raw.uuid,
    userA: raw.user_a,
    userB: raw.user_b,
    senderId: raw.sender_id,
    sentAt: raw.sent_at,
    status: raw.status.toUpperCase(),
  };
}

export function FriendshipsView() {
  const [status, setStatus] = useState("ALL");

  const adminFetch = useFetch<ApiAdminFriendship[]>("/api/admin/friendships");
  const directory = useUserDirectory();

  const allRows = (adminFetch.data ?? []).map(toAdminFriendshipRow);
  const rows = status === "ALL" ? allRows : allRows.filter((r) => r.status === status);
  const nameOf = (uuid: string) => directory.names.get(uuid) ?? uuid;

  const columns: Column<AdminFriendshipRow>[] = [
    { id: "userA", header: "User A", sort: (r) => nameOf(r.userA), cell: (r) => <span className="font-medium">{nameOf(r.userA)}</span> },
    { id: "userB", header: "User B", sort: (r) => nameOf(r.userB), cell: (r) => <span className="font-medium">{nameOf(r.userB)}</span> },
    { id: "sender", header: "Sender", sort: (r) => nameOf(r.senderId), cell: (r) => <span className="text-muted-foreground">{nameOf(r.senderId)}</span>, hideBelow: "lg" },
    { id: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
    { id: "sent", header: "Sent", sort: (r) => r.sentAt, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.sentAt)}</span>, hideBelow: "lg" },
  ];

  if (adminFetch.loading || directory.loading) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Friendships" description="Every friendship row in the database." />
      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border xl:grid-cols-1">
          {[
            { label: "Friendship rows", value: allRows.length, icon: Users },
            { label: "Accepted", value: allRows.filter((r) => r.status === "ACCEPTED").length, icon: Handshake },
            { label: "Pending", value: allRows.filter((r) => r.status === "PENDING").length, icon: Clock, attention: true },
          ].map((s) => (
            <div key={s.label} className="bg-card p-4">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <s.icon className="size-3.5" /> {s.label}
              </dt>
              <dd className={`mt-1 text-2xl font-semibold tabular-nums ${s.attention ? "text-warning" : ""}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {adminFetch.error || directory.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {adminFetch.error || directory.error}
        </p>
      ) : (
        <DataTable
          label="Friendships"
          title="All friendships"
          icon={Handshake}
          rows={rows}
          columns={columns}
          initialSort={{ id: "sent", dir: "desc" }}
          search={{ placeholder: "Search by user or status", text: (r) => `${nameOf(r.userA)} ${nameOf(r.userB)} ${r.status}` }}
          filters={<FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "PENDING", label: "Pending" }, { value: "ACCEPTED", label: "Accepted" }, { value: "REJECTED", label: "Rejected" }, { value: "CANCELLED", label: "Canceled" }]} />}
          filtersActive={status !== "ALL"}
          onResetFilters={() => setStatus("ALL")}
        />
      )}
    </>
  );
}
