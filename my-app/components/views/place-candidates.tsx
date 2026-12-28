"use client";

import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FormField } from "@/components/shared/form-field";
import { RowActions } from "@/components/shared/row-actions";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { authFetch, useFetch } from "@/lib/client";
import type { ApiErrorBody, ApiPlaceCandidate, ApiPlaceResponse } from "@/lib/types";

interface RequestRow {
  id: number;
  uuid: string;
  count: number;
  ready: boolean;
  source: ApiPlaceResponse;
}

interface Draft {
  uuid: string;
  count: number;
  name: string;
  description: string;
  latitude: string;
  longitude: string;
}

function hashId(uuid: string): number {
  let id = 0;
  for (const char of uuid) id = (id * 31 + char.charCodeAt(0)) >>> 0;
  return id || 1;
}

export function PlaceCandidates({ onVerified }: { onVerified: () => void }) {
  const [nonce, setNonce] = useState(0);
  const candidates = useFetch<ApiPlaceCandidate[]>("/api/admin/places/candidates", nonce);
  const places = useFetch<ApiPlaceResponse[]>("/api/admin/places", nonce);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const eligible = new Set((candidates.data ?? []).map((c) => c.uuid));
  const groups = new Map<string, RequestRow>();
  for (const place of places.data ?? []) {
    if (place.verified) continue;
    const existing = groups.get(place.uuid);
    if (existing) existing.count += 1;
    else groups.set(place.uuid, { id: hashId(place.uuid), uuid: place.uuid, count: 1, ready: eligible.has(place.uuid), source: place });
  }
  const rows = [...groups.values()].sort((a, b) => Number(b.ready) - Number(a.ready) || b.count - a.count);

  const openDraft = (row: RequestRow) => {
    setDraft({
      uuid: row.uuid,
      count: row.count,
      name: row.source.name,
      description: row.source.description,
      latitude: String(row.source.latitude),
      longitude: String(row.source.longitude),
    });
    setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const latitude = Number(draft.latitude);
    const longitude = Number(draft.longitude);
    if (!draft.name.trim() || !draft.description.trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError("Fill in name, description, latitude and longitude.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await authFetch(`/api/admin/places/${draft.uuid}/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: draft.name.trim(),
          description: draft.description.trim(),
          latitude,
          longitude,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
        throw new Error(body.message || body.error || `Request failed (${res.status})`);
      }
      toast.success("Place verified");
      setDraft(null);
      setNonce((n) => n + 1);
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  };

  if (candidates.loading || places.loading) return null;
  if (candidates.error || places.error) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        {candidates.error || places.error}
      </p>
    );
  }
  if (rows.length === 0) return null;

  const columns: Column<RequestRow>[] = [
    {
      id: "name",
      header: "Requested place",
      sort: (r) => r.source.name,
      className: "min-w-60",
      cell: (r) => (
        <span className="block leading-tight">
          <span className="block truncate font-medium">{r.source.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{r.source.description || "No description"}</span>
        </span>
      ),
    },
    {
      id: "count",
      header: "User requests",
      sort: (r) => r.count,
      cell: (r) => <span className="tabular-nums">{r.count}</span>,
    },
    {
      id: "status",
      header: "Verification",
      cell: (r) =>
        r.ready ? (
          <StatusBadge status="ACTIVE" />
        ) : (
          <span className="text-xs text-muted-foreground">Waiting for more requests</span>
        ),
    },
    {
      id: "coords",
      header: "Coordinates",
      sort: (r) => r.source.latitude,
      cell: (r) => `${r.source.latitude.toFixed(4)}, ${r.source.longitude.toFixed(4)}`,
      hideBelow: "lg",
    },
  ];

  return (
    <>
      <DataTable
        label="Place requests"
        title="Place requests awaiting verification"
        icon={ShieldCheck}
        rows={rows}
        columns={columns}
        emptyTitle="No place requests"
        rowActions={(r) => (
          <RowActions
            label={r.source.name}
            actions={[
              {
                label: r.ready ? "Review and verify" : "Not enough requests yet",
                icon: CheckCircle2,
                disabled: !r.ready,
                onSelect: () => openDraft(r),
              },
            ]}
          />
        )}
      />

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        {draft && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Verify place</DialogTitle>
              <DialogDescription>
                {draft.count} user requests for this place. Confirm the official details; accepting replaces the user-submitted rows with one verified place.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <FormField id="verify-name" label="Name">
                <Input
                  id="verify-name"
                  required
                  maxLength={100}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </FormField>
              <FormField id="verify-description" label="Description">
                <Textarea
                  id="verify-description"
                  required
                  maxLength={1000}
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField id="verify-latitude" label="Latitude">
                  <Input
                    id="verify-latitude"
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    required
                    value={draft.latitude}
                    onChange={(e) => setDraft({ ...draft, latitude: e.target.value })}
                  />
                </FormField>
                <FormField id="verify-longitude" label="Longitude">
                  <Input
                    id="verify-longitude"
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    required
                    value={draft.longitude}
                    onChange={(e) => setDraft({ ...draft, longitude: e.target.value })}
                  />
                </FormField>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(null)} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Verifying…" : "Verify place"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
