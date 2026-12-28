"use client";

import { useCallback, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { VisibilityBadge } from "@/components/shared/status-badge";
import { useFetch } from "@/lib/client";
import { formatDateTime, relativeTime } from "@/lib/format";
import type { ApiEventResponse, ApiPlaceResponse, Event, Visibility } from "@/lib/types";

type EventRow = Event & { placeName: string };

function toEvent(raw: ApiEventResponse, index: number, placeNames: Map<string, string>): EventRow {
  let id = 0;
  for (const char of raw.uuid) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return {
    id: id || index + 1,
    name: raw.name,
    creatorId: 0,
    description: raw.description,
    visibility: raw.visibility.toUpperCase() as Visibility,
    requestEnabled: raw.request,
    eventDate: raw.started_at,
    placeId: null,
    createdAt: "",
    placeName: placeNames.get(raw.place_id) ?? raw.place_id,
  };
}

export function EventsView() {
  const [visibility, setVisibility] = useState("ALL");
  const [timing, setTiming] = useState("ALL");
  const [requests, setRequests] = useState("ALL");

  const adminFetch = useFetch<ApiEventResponse[]>("/api/admin/events");
  const placesFetch = useFetch<ApiPlaceResponse[]>("/api/admin/places");
  const placeNames = useMemo(() => {
    const seen = new Set<string>();
    const map = new Map<string, string>();
    for (const p of placesFetch.data ?? []) {
      if (seen.has(p.uuid)) continue;
      seen.add(p.uuid);
      map.set(p.uuid, p.name);
    }
    return map;
  }, [placesFetch.data]);

  const [now, setNow] = useState<Date | null>(null);
  const mountRef = useCallback((node: HTMLDivElement | null) => {
    if (node) setNow(new Date());
  }, []);

  const rows = useMemo(() => {
    const seen = new Set<string>();
    const list = (adminFetch.data ?? [])
      .filter((raw) => {
        if (seen.has(raw.uuid)) return false;
        seen.add(raw.uuid);
        return true;
      })
      .map((raw, index) => toEvent(raw, index, placeNames));
    return list.filter((e) => {
      if (visibility !== "ALL" && e.visibility !== visibility) return false;
      if (requests !== "ALL" && String(e.requestEnabled) !== requests) return false;
      if (now && timing === "UPCOMING" && Date.parse(e.eventDate) < now.getTime()) return false;
      if (now && timing === "PAST" && Date.parse(e.eventDate) >= now.getTime()) return false;
      return true;
    });
  }, [adminFetch.data, placeNames, visibility, timing, requests, now]);

  if (adminFetch.loading) return <PageSkeleton />;

  const columns: Column<EventRow>[] = [
    { id: "place", header: "Place", sort: (e) => e.placeName, cell: (e) => <span className="font-medium">{e.placeName}</span>, hideBelow: "md" },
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
    {
      id: "date",
      header: "Date and time",
      sort: (e) => e.eventDate,
      cell: (e) => (
        <span className="leading-tight">
          <span className="block whitespace-nowrap">{formatDateTime(e.eventDate)}</span>
          <span className="block text-xs text-muted-foreground">{now ? relativeTime(e.eventDate, now) : ""}</span>
        </span>
      ),
    },
    { id: "visibility", header: "Visibility", sort: (e) => e.visibility, cell: (e) => <VisibilityBadge visibility={e.visibility} />, hideBelow: "sm" },
    { id: "requests", header: "Requests", sort: (e) => Number(e.requestEnabled), cell: (e) => (e.requestEnabled ? "Accepted" : <span className="text-muted-foreground">Off</span>), hideBelow: "xl" },
  ];

  return (
    <div ref={mountRef}>
      <PageHeader title="Events" description="Every event in the database." />
      {adminFetch.error || placesFetch.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {adminFetch.error || placesFetch.error}
        </p>
      ) : (
        <DataTable
          label="Events"
          title="All events"
          icon={CalendarDays}
          rows={rows}
          emptyTitle="No events in the database"
          columns={columns}
          initialSort={{ id: "date", dir: "desc" }}
          search={{ placeholder: "Search by name or description", text: (e) => `${e.name} ${e.description}` }}
          filters={
            <>
              <FilterSelect label="Visibility" value={visibility} onChange={setVisibility} options={[{ value: "PUBLIC", label: "Public" }, { value: "PRIVATE", label: "Private" }]} />
              <FilterSelect label="When" value={timing} onChange={setTiming} options={[{ value: "UPCOMING", label: "Upcoming" }, { value: "PAST", label: "Past" }]} />
              <FilterSelect label="Requests" value={requests} onChange={setRequests} options={[{ value: "true", label: "Accepted" }, { value: "false", label: "Off" }]} />
            </>
          }
          filtersActive={visibility !== "ALL" || timing !== "ALL" || requests !== "ALL"}
          onResetFilters={() => {
            setVisibility("ALL");
            setTiming("ALL");
            setRequests("ALL");
          }}
        />
      )}
    </div>
  );
}
