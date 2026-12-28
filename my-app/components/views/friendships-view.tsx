"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Clock, Handshake, Users } from "lucide-react";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { useFetch, useUserDirectory } from "@/lib/client";
import { formatDateTime, fullName } from "@/lib/format";
import type { ApiAdminFriendship, ApiFriendRequestResponse, ApiUserResponse, Gender, User } from "@/lib/types";

interface PendingRow {
  id: number;
  sender: User;
  sent_at: string;
  status: string;
}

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

function toUser(raw: ApiUserResponse, index: number): User {
  const parts = raw.full_name.trim().split(/\s+/);
  return {
    id: numericId(raw.uuid, index),
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
    email: "",
    birthDate: raw.birthdate,
    gender: raw.gender.toUpperCase() as Gender,
    profilePicture: raw.picture_path ? `/api/images/${raw.picture_path}` : null,
    createdAt: "",
    status: "ACTIVE",
  };
}

function toPendingRow(raw: ApiFriendRequestResponse, index: number): PendingRow {
  return { id: numericId(raw.uuid, index), sender: toUser(raw.sender, index), sent_at: raw.sent_at, status: raw.status.toUpperCase() };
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
  const params = useSearchParams();
  const focus = params.get("focus") ? Number(params.get("focus")) : null;
  const [status, setStatus] = useState(params.get("status") ?? "ALL");

  const me = useFetch<ApiUserResponse>("/api/users/me");
  const isAdmin = me.data?.role === "admin";
  const adminFetch = useFetch<ApiAdminFriendship[]>(isAdmin ? "/api/admin/friendships" : null);
  const directory = useUserDirectory();
  const friendsFetch = useFetch<ApiUserResponse[]>(isAdmin ? null : "/api/friends");
  const pendingFetch = useFetch<ApiFriendRequestResponse[]>(isAdmin ? null : "/api/friends/requests/pending");

  if (me.loading || (isAdmin ? adminFetch.loading || directory.loading : friendsFetch.loading || pendingFetch.loading)) {
    return <PageSkeleton />;
  }

  if (isAdmin) {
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
    return (
      <>
        <PageHeader title="Friendships" description="Admin view: every friendship row in the database." />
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

  const friends = (friendsFetch.data ?? []).map(toUser);
  const pending = (pendingFetch.data ?? []).map(toPendingRow);

  const friendColumns: Column<User>[] = [
    { id: "name", header: "Friend", sort: (u) => fullName(u), cell: (u) => <UserCell user={u} size="xs" link={false} /> },
    { id: "gender", header: "Gender", sort: (u) => u.gender, cell: (u) => u.gender.toLowerCase(), hideBelow: "md" },
  ];

  const pendingColumns: Column<PendingRow>[] = [
    { id: "sender", header: "Sender", sort: (r) => fullName(r.sender), cell: (r) => <UserCell user={r.sender} size="xs" link={false} /> },
    { id: "sent", header: "Sent", sort: (r) => r.sent_at, cell: (r) => <span className="text-muted-foreground">{formatDateTime(r.sent_at)}</span> },
    { id: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <>
      <PageHeader title="Friendships" description="Friends and pending friend requests on LINK." />

      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border xl:grid-cols-1">
          {[
            { label: "Friends", value: friends.length, icon: Users },
            { label: "Pending requests", value: pending.length, icon: Clock, attention: true },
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

      {friendsFetch.error || pendingFetch.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {friendsFetch.error || pendingFetch.error}
        </p>
      ) : (
        <div className="space-y-6">
          <DataTable
            label="Friends"
            title="Friends"
            icon={Handshake}
            rows={friends}
            columns={friendColumns}
            highlightId={focus}
            initialSort={{ id: "name", dir: "asc" }}
            search={{ placeholder: "Search by name", text: (u) => fullName(u) }}
          />
          <DataTable
            label="Pending requests"
            title="Pending requests"
            icon={Clock}
            rows={status === "ALL" ? pending : pending.filter((r) => r.status === status)}
            columns={pendingColumns}
            initialSort={{ id: "sent", dir: "desc" }}
            search={{ placeholder: "Search by sender", text: (r) => fullName(r.sender) }}
            filters={<FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "PENDING", label: "Pending" }, { value: "ACCEPTED", label: "Accepted" }, { value: "REJECTED", label: "Rejected" }, { value: "CANCELLED", label: "Canceled" }]} />}
            filtersActive={status !== "ALL"}
            onResetFilters={() => setStatus("ALL")}
          />
        </div>
      )}
    </>
  );
}
