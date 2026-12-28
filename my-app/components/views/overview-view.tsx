"use client";

import Link from "next/link";
import { CalendarDays, Handshake, MapPin, Users } from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { useFetch } from "@/lib/client";
import type { ApiPlaceResponse, ApiUserResponse } from "@/lib/types";

export function OverviewView() {
  const stats = useFetch<{ users: number; places: number; events: number }>("/api/admin/stats");
  const me = useFetch<ApiUserResponse>("/api/users/me");
  const isAdmin = me.data?.role === "admin";
  const places = useFetch<ApiPlaceResponse[]>(
    me.loading ? null : isAdmin ? "/api/admin/places" : "/api/places",
  );
  const candidates = useFetch<{ uuid: string; count: number }[]>(
    isAdmin ? "/api/admin/places/candidates" : null,
  );

  if (stats.loading || me.loading) return <PageSkeleton />;

  const cards = [
    { label: "Users", icon: Users, value: stats.data?.users ?? 0 },
    { label: "Places", icon: MapPin, value: stats.data?.places ?? 0 },
    { label: "Events", icon: CalendarDays, value: stats.data?.events ?? 0 },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description={me.data ? `Signed in as ${me.data.full_name}.` : "LINK admin overview."} />

      {stats.error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{stats.error}</p>
      ) : (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="grid gap-px border-b bg-border sm:grid-cols-3">
            {cards.map((c) => (
              <KpiCard key={c.label} label={c.label} icon={c.icon} value={c.value} previous={0} selected={false} onSelect={() => {}} />
            ))}
          </div>
        </section>
      )}

      <section className="rounded-xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-medium">
          <Handshake className="size-4" /> Places
        </h2>
        {places.error ? (
          <p className="mt-3 text-sm text-destructive">{places.error}</p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            {places.data
              ? `${places.data.length} places loaded from ${isAdmin ? "/api/admin/places" : "/api/places"}.`
              : "Loading…"}
            {isAdmin && candidates.data ? (
              <>
                {" "}
                {candidates.data.length} verification candidate(s).{" "}
                {candidates.data.length > 0 && (
                  <Link href="/places" className="font-medium underline underline-offset-3">
                    Review in Places
                  </Link>
                )}
              </>
            ) : null}
          </p>
        )}
      </section>
    </div>
  );
}
