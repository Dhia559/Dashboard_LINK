"use client";

import { useState } from "react";
import { Search, Users as UsersIcon } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { UserCell } from "@/components/shared/user-avatar";
import { Input } from "@/components/ui/input";
import { useFetch, useFetchMany } from "@/lib/client";
import { fullName } from "@/lib/format";
import type { ApiUserResponse, Gender, User } from "@/lib/types";

const PREFIXES = "abcdefghijklmnopqrstuvwxyz0123456789".split("");

function toUser(raw: ApiUserResponse, index: number): User {
  let id = 0;
  for (const char of raw.uuid) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  const parts = raw.full_name.trim().split(/\s+/);
  return {
    id: id || index + 1,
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

export function UsersView() {
  const [name, setName] = useState("");
  const query = name.trim();
  const me = useFetch<ApiUserResponse>("/api/users/me");
  const paths = [
    "/api/users/me",
    ...(query ? [`/api/users?name=${encodeURIComponent(query)}`] : PREFIXES.map((p) => `/api/users?name=${p}`)),
  ];
  const result = useFetchMany<ApiUserResponse>(paths);

  const byUuid = new Map<string, ApiUserResponse>();
  for (const raw of result.data) byUuid.set(raw.uuid, raw);
  const rows = [...byUuid.values()].map(toUser);

  const columns: Column<User>[] = [
    { id: "name", header: "User", sort: (u) => fullName(u), cell: (u) => <UserCell user={u} link={false} /> },
    { id: "gender", header: "Gender", sort: (u) => u.gender, cell: (u) => u.gender.toLowerCase(), hideBelow: "md" },
    { id: "birthDate", header: "Birth date", sort: (u) => u.birthDate, cell: (u) => <span className="text-muted-foreground">{u.birthDate}</span>, hideBelow: "lg" },
  ];

  return (
    <>
      <PageHeader title="Users" description={me.data ? `Signed in as ${me.data.full_name}.` : "LINK users."} />
      <div className="mb-4 max-w-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Search by name prefix…" className="pl-9" />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Backend supports prefix search (`/api/users?name=`); by default all name prefixes are loaded.</p>
      </div>

      {result.loading ? (
        <PageSkeleton />
      ) : result.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{result.error}</p>
      ) : (
        <DataTable
          label="Users"
          title="Users"
          icon={UsersIcon}
          rows={rows}
          columns={columns}
          initialSort={{ id: "name", dir: "asc" }}
          search={{ placeholder: "Filter loaded users", text: (u) => fullName(u) }}
          emptyTitle={query ? "No users match that prefix" : "No users found"}
        />
      )}
    </>
  );
}
