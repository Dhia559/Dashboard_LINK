"use client";

// Domain operations that touch more than one table, so pages don't have to
// remember the rules (e.g. accepting an invitation creates a participation).

import { useCallback } from "react";
import { useStore } from "./store";
import type { ParticipationSource, ResponseStatus } from "./types";

export function useDomain() {
  const { db, create, remove } = useStore();

  /** Keeps a participation record in sync with an invitation/request status. */
  const syncParticipation = useCallback(
    (userId: number, eventId: number, source: ParticipationSource, status: ResponseStatus) => {
      if (!db) return;
      const existing = db.participations.find((p) => p.userId === userId && p.eventId === eventId);
      if (status === "ACCEPTED" && !existing) {
        const event = db.events.find((e) => e.id === eventId);
        const isPast = event ? Date.parse(event.eventDate) < Date.now() : false;
        create("participations", {
          userId,
          eventId,
          source,
          attendance: isPast ? "ATTENDED" : "GOING",
          joinedAt: new Date().toISOString(),
        });
      }
      if (status !== "ACCEPTED" && existing && existing.source === source) {
        remove("participations", [existing.id]);
      }
    },
    [db, create, remove],
  );

  return { syncParticipation };
}
