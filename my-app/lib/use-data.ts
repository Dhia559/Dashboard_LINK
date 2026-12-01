"use client";

import { useMemo } from "react";
import { buildLookup } from "./stats";
import { useStore } from "./store";

/**
 * Store data + fast lookups + a stable "now" for the current render pass.
 * Returns null until localStorage has been read (and always on the server),
 * so views render a skeleton instead of mismatched content.
 */
export function useData() {
  const store = useStore();
  const { db } = store;
  return useMemo(() => {
    if (!db) return null;
    return { ...store, db, look: buildLookup(db), now: new Date() };
  }, [store, db]);
}
