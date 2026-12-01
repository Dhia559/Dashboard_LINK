"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Ban, CheckCircle2, Eye, Pencil, Plus, Trash2, Users as UsersIcon } from "lucide-react";
import { toast } from "sonner";
import { UserFormDialog } from "@/components/forms/user-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, FilterSelect, RecordId, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { age, formatDate, fullName } from "@/lib/format";
import { lastDays, startOfDay, userAggregates } from "@/lib/stats";
import { deletionImpact } from "@/lib/store";
import type { User } from "@/lib/types";
import { useData } from "@/lib/use-data";

const AGE_BANDS = [
  { value: "13-17", label: "13–17", min: 13, max: 17 },
  { value: "18-24", label: "18–24", min: 18, max: 24 },
  { value: "25-34", label: "25–34", min: 25, max: 34 },
  { value: "35+", label: "35 and over", min: 35, max: 200 },
];

const JOINED = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "Last 30 days" },
];

export function UsersView() {
  const data = useData();
  const router = useRouter();
  const params = useSearchParams();
  const [gender, setGender] = useState("ALL");
  const [ageBand, setAgeBand] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [joined, setJoined] = useState(params.get("joined") ?? "ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | undefined>();
  const [toDelete, setToDelete] = useState<User[]>([]);

  const agg = useMemo(() => (data ? userAggregates(data.db) : null), [data]);

  const rows = useMemo(() => {
    if (!data) return [];
    const { db, now } = data;
    const joinedFrom = joined === "today" ? startOfDay(now) : joined === "week" ? lastDays(now, 7) : joined === "month" ? lastDays(now, 30) : null;
    const band = AGE_BANDS.find((b) => b.value === ageBand);
    return db.users.filter((u) => {
      if (gender !== "ALL" && u.gender !== gender) return false;
      if (status !== "ALL" && u.status !== status) return false;
      if (band) {
        const a = age(u.birthDate, now);
        if (a < band.min || a > band.max) return false;
      }
      if (joinedFrom && Date.parse(u.createdAt) < joinedFrom.getTime()) return false;
      return true;
    });
  }, [data, gender, ageBand, status, joined]);

  if (!data || !agg) return <PageSkeleton />;
  const { db, now, updateMany, remove } = data;

  const columns: Column<User>[] = [
    { id: "name", header: "Name", sort: (u) => fullName(u), cell: (u) => <UserCell user={u} secondary={u.email} />, className: "min-w-56" },
    { id: "id", header: "User ID", sort: (u) => u.id, cell: (u) => <RecordId id={u.id} />, hideBelow: "md" },
    { id: "gender", header: "Gender", sort: (u) => u.gender, cell: (u) => (u.gender === "FEMALE" ? "Female" : "Male"), hideBelow: "lg" },
    {
      id: "age",
      header: "Age",
      sort: (u) => age(u.birthDate, now),
      cell: (u) => (
        <span className="tabular-nums">
          {age(u.birthDate, now)}
          <span className="ml-1.5 text-xs text-muted-foreground">{formatDate(u.birthDate)}</span>
        </span>
      ),
      hideBelow: "lg",
    },
    { id: "friends", header: "Friends", sort: (u) => agg.friends(u.id), cell: (u) => <span className="tabular-nums">{agg.friends(u.id)}</span>, hideBelow: "sm" },
    { id: "events", header: "Events created", sort: (u) => agg.eventsCreated(u.id), cell: (u) => <span className="tabular-nums">{agg.eventsCreated(u.id)}</span>, hideBelow: "xl" },
    { id: "joined", header: "Joined", sort: (u) => u.createdAt, cell: (u) => <span className="text-muted-foreground">{formatDate(u.createdAt)}</span>, hideBelow: "xl" },
    { id: "status", header: "Status", sort: (u) => u.status, cell: (u) => <StatusBadge status={u.status} /> },
  ];

  const filtersActive = gender !== "ALL" || ageBand !== "ALL" || status !== "ALL" || joined !== "ALL";

  return (
    <>
      <PageHeader
        title="Users"
        description="Everyone with a LINK account. Open a profile to see their friends, places and events."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            <Plus /> Create user
          </Button>
        }
      />

      <DataTable
        label="Users"
        title="All users"
        icon={UsersIcon}
        rows={rows}
        columns={columns}
        initialSort={{ id: "joined", dir: "desc" }}
        search={{ placeholder: "Search by name, email or ID", text: (u) => `${fullName(u)} ${u.email} ${u.id}` }}
        filtersActive={filtersActive}
        onResetFilters={() => {
          setGender("ALL");
          setAgeBand("ALL");
          setStatus("ALL");
          setJoined("ALL");
        }}
        filters={
          <>
            <FilterSelect label="Gender" value={gender} onChange={setGender} options={[{ value: "FEMALE", label: "Female" }, { value: "MALE", label: "Male" }]} />
            <FilterSelect label="Age" value={ageBand} onChange={setAgeBand} options={AGE_BANDS} />
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { value: "ACTIVE", label: "Active" },
                { value: "UNVERIFIED", label: "Unverified" },
                { value: "SUSPENDED", label: "Suspended" },
              ]}
            />
            <FilterSelect label="Joined" value={joined} onChange={setJoined} options={JOINED} />
          </>
        }
        onRowClick={(u) => router.push(`/users/${u.id}`)}
        bulkActions={(selected, clear) => (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                updateMany("users", selected.map((u) => u.id), { status: "ACTIVE" });
                toast.success(`Activated ${selected.length} ${selected.length === 1 ? "user" : "users"}`);
                clear();
              }}
            >
              <CheckCircle2 /> Activate
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                updateMany("users", selected.map((u) => u.id), { status: "SUSPENDED" });
                toast.success(`Suspended ${selected.length} ${selected.length === 1 ? "user" : "users"}`);
                clear();
              }}
            >
              <Ban /> Suspend
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setToDelete(selected)}>
              <Trash2 /> Delete
            </Button>
          </>
        )}
        rowActions={(u) => (
          <RowActions
            label={fullName(u)}
            actions={[
              { label: "View profile", icon: Eye, onSelect: () => router.push(`/users/${u.id}`) },
              {
                label: "Edit",
                icon: Pencil,
                onSelect: () => {
                  setEditing(u);
                  setFormOpen(true);
                },
              },
              { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setToDelete([u]) },
            ]}
          />
        )}
      />

      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} user={editing} />

      <ConfirmDialog
        open={toDelete.length > 0}
        onOpenChange={(o) => !o && setToDelete([])}
        title={toDelete.length === 1 ? `Delete ${fullName(toDelete[0])}?` : `Delete ${toDelete.length} users?`}
        description="Their account is removed from LINK. This can't be undone."
        impact={toDelete.length ? deletionImpact(db, "users", toDelete.map((u) => u.id)) : []}
        confirmLabel={toDelete.length === 1 ? "Delete user" : `Delete ${toDelete.length} users`}
        onConfirm={() => {
          remove("users", toDelete.map((u) => u.id));
          toast.success(toDelete.length === 1 ? `Deleted ${fullName(toDelete[0])}` : `Deleted ${toDelete.length} users`);
        }}
      />
    </>
  );
}
