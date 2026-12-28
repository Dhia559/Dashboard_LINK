"use client";

import { useCallback, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { DataTable, FilterSelect, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { VisibilityBadge } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFetch, useFetchMany } from "@/lib/client";
import { formatDateTime, relativeTime } from "@/lib/format";
import type { ApiEventResponse, ApiPlaceResponse, ApiUserResponse, Event, Visibility } from "@/lib/types";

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
  const [placeUuid, setPlaceUuid] = useState("ALL");
  const [visibility, setVisibility] = useState("ALL");
  const [timing, setTiming] = useState("ALL");
  const [requests, setRequests] = useState("ALL");

  const me = useFetch<ApiUserResponse>("/api/users/me");
  const isAdmin = me.data?.role === "admin";
  const placesFetch = useFetch<ApiPlaceResponse[]>(
    me.loading ? null : isAdmin ? "/api/admin/places" : "/api/places",
  );
  const places = useMemo(() => {
    const seen = new Set<string>();
    return (placesFetch.data ?? []).filter((p) => {
      if (seen.has(p.uuid)) return false;
      seen.add(p.uuid);
      return true;
    });
  }, [placesFetch.data]);
  const placeNames = useMemo(() => new Map(places.map((p) => [p.uuid, p.name])), [places]);
  const allPaths = useMemo(() => places.map((p) => `/api/places/${p.uuid}/events/available`), [places]);
  const allPlaces = isAdmin || placeUuid === "ALL";
  const adminFetch = useFetch<ApiEventResponse[]>(isAdmin ? "/api/admin/events" : null);
  const singleFetch = useFetch<ApiEventResponse[]>(isAdmin || allPlaces ? null : `/api/places/${placeUuid}/events/available`);
  const allFetch = useFetchMany<ApiEventResponse>(isAdmin ? [] : allPlaces ? allPaths : []);
  const eventsLoading = isAdmin ? adminFetch.loading : allPlaces ? allFetch.loading : singleFetch.loading;
  const eventsError = isAdmin ? adminFetch.error : allPlaces ? allFetch.error : singleFetch.error;

  const [now, setNow] = useState<Date | null>(null);
  const mountRef = useCallback((node: HTMLDivElement | null) => {
    if (node) setNow(new Date());
  }, []);
  const rows = useMemo(() => {
    const eventsData = isAdmin ? (adminFetch.data ?? []) : allPlaces ? allFetch.data : (singleFetch.data ?? []);
    const seen = new Set<string>();
    const list = eventsData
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
  }, [isAdmin, allPlaces, adminFetch.data, allFetch.data, singleFetch.data, placeNames, visibility, timing, requests, now]);

  if (eventsLoading || (!isAdmin && placesFetch.loading)) return <PageSkeleton />;

  const columns: Column<EventRow>[] = [
    ...(allPlaces
      ? [{ id: "place", header: "Place", sort: (e: EventRow) => e.placeName, cell: (e: EventRow) => <span className="font-medium">{e.placeName}</span>, hideBelow: "md" as const }]
      : []),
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
      <PageHeader
        title="Events"
        description={isAdmin ? "Admin view: every event in the database." : "Upcoming events visible to you across all places or a selected place (verified places, your places and your friends' places)."}
      />
      {(!isAdmin && placesFetch.error) || eventsError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {eventsError || placesFetch.error}
        </p>
      ) : (
        <DataTable
          label="Events"
          title={isAdmin ? "All events" : allPlaces ? "Available events (all places)" : "Available events"}
          icon={CalendarDays}
          rows={rows}
          emptyTitle={isAdmin ? "No events in the database" : "No events visible for this account or place"}
          columns={columns}
          initialSort={{ id: "date", dir: "desc" }}
          search={{ placeholder: "Search by name or description", text: (e) => `${e.name} ${e.description}` }}
          filters={
            <>
              {isAdmin ? null : (
                <Select value={placeUuid} onValueChange={setPlaceUuid}>
                  <SelectTrigger className="h-8 min-w-40" aria-label="Place">
                    <SelectValue placeholder="Select place" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All places</SelectItem>
                    {places.map((p) => (
                      <SelectItem key={p.uuid} value={p.uuid}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <FilterSelect label="Visibility" value={visibility} onChange={setVisibility} options={[{ value: "PUBLIC", label: "Public" }, { value: "PRIVATE", label: "Private" }]} />
              <FilterSelect label="When" value={timing} onChange={setTiming} options={[{ value: "UPCOMING", label: "Upcoming" }, { value: "PAST", label: "Past" }]} />
              <FilterSelect label="Requests" value={requests} onChange={setRequests} options={[{ value: "true", label: "Accepted" }, { value: "false", label: "Off" }]} />
            </>
          }
          filtersActive={(!isAdmin && !allPlaces) || visibility !== "ALL" || timing !== "ALL" || requests !== "ALL"}
          onResetFilters={() => {
            setPlaceUuid("ALL");
            setVisibility("ALL");
            setTiming("ALL");
            setRequests("ALL");
          }}
        />
      )}
    </div>
  );
}
