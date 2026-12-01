"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Eye, Handshake, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { FriendshipFormDialog } from "@/components/forms/relation-forms";
import { StatsChart } from "@/components/dashboard/StatsChart";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, FilterSelect, RecordId, type Column } from "@/components/shared/data-table";
import { DetailSheet, SheetSection } from "@/components/shared/detail-sheet";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConnectionPair, UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, fullName } from "@/lib/format";
import { lastDays } from "@/lib/stats";
import type { Friendship, FriendshipStatus } from "@/lib/types";
import { useData } from "@/lib/use-data";

const STATUSES: { value: FriendshipStatus; label: string }[] = [
  { value: "ACCEPTED", label: "Accepted" },
  { value: "PENDING", label: "Pending" },
  { value: "REFUSED", label: "Refused" },
  { value: "CANCELED", label: "Canceled" },
];

export function FriendshipsView() {
  const data = useData();
  const params = useSearchParams();
  const focus = params.get("focus") ? Number(params.get("focus")) : null;
  const [status, setStatus] = useState(params.get("status") ?? "ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Friendship | undefined>();
  const [viewingId, setViewingId] = useState<number | null>(focus);
  const [toDelete, setToDelete] = useState<Friendship[]>([]);

  const rows = useMemo(() => (data ? data.db.friendships.filter((f) => status === "ALL" || f.status === status) : []), [data, status]);

  if (!data) return <PageSkeleton />;
  const { db, look, now, updateMany, remove } = data;

  const setStatusFor = (items: Friendship[], next: FriendshipStatus) => {
    const respondedAt = next === "PENDING" ? null : new Date().toISOString();
    updateMany("friendships", items.map((f) => f.id), { status: next, respondedAt });
    toast.success(`${items.length === 1 ? "Friendship" : `${items.length} friendships`} marked as ${next.toLowerCase()}`);
  };
  const viewing = viewingId !== null ? db.friendships.find((f) => f.id === viewingId) : undefined;
  const openEdit = (f: Friendship) => {
    setEditing(f);
    setFormOpen(true);
  };

  const accepted = db.friendships.filter((f) => f.status === "ACCEPTED").length;
  const pending = db.friendships.filter((f) => f.status === "PENDING").length;
  const thisWeek = db.friendships.filter((f) => Date.parse(f.createdAt) >= lastDays(now, 7).getTime()).length;

  const columns: Column<Friendship>[] = [
    {
      id: "pair",
      header: "Connection",
      sort: (f) => f.id,
      cell: (f) => (
        <span className="flex items-center gap-2.5">
          <ConnectionPair a={look.user(f.user1Id)} b={look.user(f.user2Id)} size="xs" />
          <RecordId id={f.id} />
        </span>
      ),
    },
    { id: "user1", header: "User 1", sort: (f) => fullName(look.user(f.user1Id)), cell: (f) => <UserCell user={look.user(f.user1Id)} size="xs" /> },
    { id: "user2", header: "User 2", sort: (f) => fullName(look.user(f.user2Id)), cell: (f) => <UserCell user={look.user(f.user2Id)} size="xs" />, hideBelow: "sm" },
    { id: "requester", header: "Requester", sort: (f) => fullName(look.user(f.requesterId)), cell: (f) => fullName(look.user(f.requesterId)), hideBelow: "lg" },
    { id: "created", header: "Created", sort: (f) => f.createdAt, cell: (f) => formatDate(f.createdAt), hideBelow: "md" },
    { id: "responded", header: "Responded", sort: (f) => f.respondedAt ?? "", cell: (f) => <span className="text-muted-foreground">{formatDate(f.respondedAt)}</span>, hideBelow: "lg" },
    { id: "status", header: "Status", sort: (f) => f.status, cell: (f) => <StatusBadge status={f.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Friendships"
        description="Every friend request on LINK, from first request to answer."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            <Plus /> Create friendship
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border xl:grid-cols-1">
          {[
            { label: "Accepted friendships", value: accepted, onClick: () => setStatus("ACCEPTED") },
            { label: "Requests in the last 7 days", value: thisWeek },
            { label: "Waiting for an answer", value: pending, onClick: () => setStatus("PENDING"), attention: true },
          ].map((s) => (
            <div key={s.label} className="bg-card p-4">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="mt-1">
                {s.onClick ? (
                  <button
                    type="button"
                    onClick={s.onClick}
                    className={`rounded text-2xl font-semibold tabular-nums outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 ${s.attention ? "text-warning" : ""}`}
                  >
                    {s.value}
                  </button>
                ) : (
                  <span className="text-2xl font-semibold tabular-nums">{s.value}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="xl:col-span-2">
          <StatsChart title="New friend requests over time" dates={db.friendships.map((f) => f.createdAt)} now={now} unit="friend requests" color="var(--chart-2)" />
        </div>
      </div>

      <DataTable
        label="Friendships"
        title="All friendships"
        icon={Handshake}
        rows={rows}
        columns={columns}
        highlightId={focus}
        initialSort={{ id: "created", dir: "desc" }}
        search={{
          placeholder: "Search by name or friendship ID",
          text: (f) => `${fullName(look.user(f.user1Id))} ${fullName(look.user(f.user2Id))} ${f.id}`,
        }}
        filters={<FilterSelect label="Status" value={status} onChange={setStatus} options={STATUSES} />}
        filtersActive={status !== "ALL"}
        onResetFilters={() => setStatus("ALL")}
        onRowClick={(f) => setViewingId(f.id)}
        bulkActions={(selected, clear) => (
          <>
            <Button size="sm" variant="outline" onClick={() => {
                setStatusFor(selected, "ACCEPTED");
                clear();
              }}>
              <Check /> Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => {
                setStatusFor(selected, "REFUSED");
                clear();
              }}>
              <X /> Refuse
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setToDelete(selected)}>
              <Trash2 /> Delete
            </Button>
          </>
        )}
        rowActions={(f) => (
          <RowActions
            label={`friendship #${f.id}`}
            actions={[
              { label: "View details", icon: Eye, onSelect: () => setViewingId(f.id) },
              { label: "Edit status", icon: Pencil, onSelect: () => openEdit(f) },
              ...(f.status === "PENDING"
                ? [
                    { label: "Accept", icon: Check, onSelect: () => setStatusFor([f], "ACCEPTED") },
                    { label: "Refuse", icon: X, onSelect: () => setStatusFor([f], "REFUSED") },
                  ]
                : []),
              { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete([f]) },
            ]}
          />
        )}
      />

      <DetailSheet
        open={!!viewing}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing ? `Friendship #${viewing.id}` : ""}
        description={viewing ? `${fullName(look.user(viewing.user1Id))} and ${fullName(look.user(viewing.user2Id))}` : undefined}
        footer={
          viewing && (
            <>
              <Button variant="destructive" onClick={() => setToDelete([viewing])}>
                <Trash2 /> Delete
              </Button>
              <Button variant="outline" onClick={() => openEdit(viewing)}>
                <Pencil /> Edit status
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <>
            <div className="flex items-center gap-3">
              <StatusBadge status={viewing.status} />
              {viewing.status === "PENDING" && (
                <div className="ml-auto flex gap-2">
                  <Button size="sm" onClick={() => setStatusFor([viewing], "ACCEPTED")}>
                    <Check /> Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setStatusFor([viewing], "REFUSED")}>
                    <X /> Refuse
                  </Button>
                </div>
              )}
            </div>
            <SheetSection title="People">
              <div className="space-y-2">
                {[viewing.user1Id, viewing.user2Id].map((uid) => {
                  const u = look.user(uid);
                  const friends = db.friendships.filter((f) => f.status === "ACCEPTED" && (f.user1Id === uid || f.user2Id === uid)).length;
                  return (
                    <div key={uid} className="flex items-center justify-between rounded-lg border p-3">
                      <UserCell user={u} secondary={u ? `${u.email}, ${friends} friends` : undefined} size="md" />
                      {uid === viewing.requesterId && <span className="text-xs text-muted-foreground">Sent the request</span>}
                    </div>
                  );
                })}
              </div>
            </SheetSection>
            <SheetSection title="Timeline">
              <DetailList
                items={[
                  { label: "Requested", value: formatDateTime(viewing.createdAt) },
                  { label: "Answered", value: viewing.respondedAt ? formatDateTime(viewing.respondedAt) : "Not answered yet" },
                ]}
              />
            </SheetSection>
          </>
        )}
      </DetailSheet>

      <FriendshipFormDialog open={formOpen} onOpenChange={setFormOpen} friendship={editing} />

      <ConfirmDialog
        open={toDelete.length > 0}
        onOpenChange={(o) => !o && setToDelete([])}
        title={toDelete.length === 1 ? "Delete this friendship?" : `Delete ${toDelete.length} friendships?`}
        description="Both people stay on LINK, but the friendship record is removed. This can't be undone."
        confirmLabel={toDelete.length === 1 ? "Delete friendship" : `Delete ${toDelete.length} friendships`}
        onConfirm={() => {
          remove("friendships", toDelete.map((f) => f.id));
          if (viewing && toDelete.some((f) => f.id === viewing.id)) setViewingId(null);
          toast.success(toDelete.length === 1 ? "Friendship deleted" : `${toDelete.length} friendships deleted`);
        }}
      />
    </>
  );
}
