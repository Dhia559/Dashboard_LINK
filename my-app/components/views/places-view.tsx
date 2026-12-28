"use client";

import { useState } from "react";
import { ExternalLink, Eye, MapPin } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { DataTable, type Column } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { DetailSheet } from "@/components/shared/detail-sheet";
import { DetailList } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { PlaceThumb } from "@/components/shared/place-thumb";
import { RowActions } from "@/components/shared/row-actions";
import { PageSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useFetch } from "@/lib/client";
import type { ApiPlaceResponse, ApiUserResponse, Place } from "@/lib/types";
import { PlaceCandidates } from "./place-candidates";

function toPlace(raw: ApiPlaceResponse, index: number): Place {
  return {
    id: index + 1,
    name: raw.name,
    ownerId: 0,
    description: raw.description,
    latitude: raw.latitude,
    longitude: raw.longitude,
    picture: raw.picture_path ? `/api/images/${raw.picture_path}` : null,
    createdAt: "",
    verified: raw.verified,
  };
}

export function PlacesView() {
  const params = useSearchParams();
  const focus = params.get("focus") ? Number(params.get("focus")) : null;
  const [viewingId, setViewingId] = useState<number | null>(focus);
  const [nonce, setNonce] = useState(0);
  const me = useFetch<ApiUserResponse>("/api/users/me");
  const isAdmin = me.data?.role === "admin";
  const { data, error, loading } = useFetch<ApiPlaceResponse[]>(
    me.loading ? null : isAdmin ? "/api/admin/places" : "/api/places",
    nonce,
  );

  const rows = (data ?? [])
    .filter((p, i, all) => all.findIndex((x) => x.uuid === p.uuid) === i)
    .map(toPlace);
  const viewing = viewingId !== null ? rows.find((p) => p.id === viewingId) : undefined;

  if (loading) return <PageSkeleton />;

  const columns: Column<Place>[] = [
    {
      id: "name",
      header: "Place",
      sort: (p) => p.name,
      className: "min-w-64 max-w-96",
      cell: (p) => (
        <span className="flex items-center gap-3">
          <PlaceThumb place={p} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-medium">{p.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{p.description || "No description"}</span>
          </span>
        </span>
      ),
    },
    { id: "status", header: "Status", sort: (p) => String(p.verified), cell: (p) => <StatusBadge status={p.verified ? "VERIFIED" : "UNVERIFIED"} /> },
    { id: "lat", header: "Latitude", sort: (p) => p.latitude, cell: (p) => <span className="tabular-nums">{p.latitude.toFixed(4)}</span>, hideBelow: "lg" },
    { id: "lng", header: "Longitude", sort: (p) => p.longitude, cell: (p) => <span className="tabular-nums">{p.longitude.toFixed(4)}</span>, hideBelow: "lg" },
  ];

  return (
    <>
      <PageHeader
        title="Places"
        description={
          isAdmin
            ? "Admin view: unverified place requests on top, all recorded places below."
            : "Verified places plus your own and your friends' places."
        }
      />
      {error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>
      ) : (
        <>
          {isAdmin && <PlaceCandidates onVerified={() => setNonce((n) => n + 1)} />}
          <DataTable
            label="Places"
            title="All places"
            icon={MapPin}
            rows={rows}
            columns={columns}
            highlightId={focus}
            initialSort={{ id: "name", dir: "asc" }}
            search={{ placeholder: "Search by name, latitude or longitude", text: (p) => `${p.name} ${p.latitude} ${p.longitude}` }}
            onRowClick={(p) => setViewingId(p.id)}
            rowActions={(p) => (
              <RowActions label={p.name} actions={[{ label: "View details", icon: Eye, onSelect: () => setViewingId(p.id) }]} />
            )}
          />
        </>
      )}

      <DetailSheet
        open={!!viewing}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing?.name ?? ""}
        description={viewing ? `Place #${viewing.id}` : undefined}
      >
        {viewing && (
          <>
            <PlaceThumb place={viewing} className="h-44 w-full" />
            <p className="text-sm leading-relaxed">{viewing.description || "No description."}</p>
            <DetailList
              items={[
                { label: "Latitude", value: <span className="tabular-nums">{viewing.latitude}</span> },
                { label: "Longitude", value: <span className="tabular-nums">{viewing.longitude}</span> },
              ]}
            />
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://www.openstreetmap.org/?mlat=${viewing.latitude}&mlon=${viewing.longitude}#map=16/${viewing.latitude}/${viewing.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink /> Open in OpenStreetMap
              </a>
            </Button>
          </>
        )}
      </DetailSheet>
    </>
  );
}
