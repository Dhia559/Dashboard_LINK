"use client";

// Client-side data store.
//
// The whole mock database lives in a small module-level store that persists
// to localStorage. Components subscribe with React's useSyncExternalStore,
// which is the official way to read browser storage:
//   • on the server (and during hydration) they see `db: null` → skeletons,
//   • in the browser they see the real data, with no hydration mismatch.
// When the Go API is ready, these CRUD helpers are the single place to swap
// for real fetch calls.

import { useMemo, useSyncExternalStore } from "react";
import { generateMockDatabase } from "./mock-data";
import type { CollectionName, Database } from "./types";

const STORAGE_KEY = "link-admin:db:v5";
const SESSION_KEY = "link-admin:session:v1";

export type Row<K extends CollectionName> = Database[K][number];

export interface AdminProfile {
  name: string;
  email: string;
}

export interface Session {
  signedIn: boolean;
  admin: AdminProfile;
}

interface State {
  db: Database | null;
  session: Session;
}

const DEFAULT_SESSION: Session = { signedIn: true, admin: { name: "Platform admin", email: "admin@link.app" } };
const SERVER_STATE: State = { db: null, session: DEFAULT_SESSION };

// ── Pure helpers (also used to preview the impact of a deletion) ────────────
export function removeWithCascade(db: Database, name: CollectionName, ids: number[]): Database {
  const gone = new Set(ids);
  let next: Database = { ...db, [name]: (db[name] as { id: number }[]).filter((r) => !gone.has(r.id)) };

  if (name === "users") {
    const ownedPlaces = db.places.filter((p) => gone.has(p.ownerId)).map((p) => p.id);
    const createdEvents = db.events.filter((e) => gone.has(e.creatorId)).map((e) => e.id);
    next = {
      ...next,
      friendships: next.friendships.filter((f) => !gone.has(f.user1Id) && !gone.has(f.user2Id)),
      invitations: next.invitations.filter((i) => !gone.has(i.senderId) && !gone.has(i.receiverId)),
      requests: next.requests.filter((r) => !gone.has(r.userId)),
      participations: next.participations.filter((p) => !gone.has(p.userId)),
    };
    if (ownedPlaces.length) next = removeWithCascade(next, "places", ownedPlaces);
    if (createdEvents.length) next = removeWithCascade(next, "events", createdEvents);
  }
  if (name === "events") {
    next = {
      ...next,
      invitations: next.invitations.filter((i) => !gone.has(i.eventId)),
      requests: next.requests.filter((r) => !gone.has(r.eventId)),
      participations: next.participations.filter((p) => !gone.has(p.eventId)),
    };
  }
  if (name === "places") {
    // Events survive the loss of their place; they become "no place set".
    next = { ...next, events: next.events.map((e) => (e.placeId !== null && gone.has(e.placeId) ? { ...e, placeId: null } : e)) };
  }
  return next;
}

const LABELS: Record<CollectionName, [string, string]> = {
  users: ["user", "users"],
  friendships: ["friendship", "friendships"],
  places: ["place", "places"],
  events: ["event", "events"],
  invitations: ["invitation", "invitations"],
  requests: ["request", "requests"],
  participations: ["participation record", "participation records"],
};

export function pluralize(name: CollectionName, count: number) {
  return `${count} ${LABELS[name][count === 1 ? 0 : 1]}`;
}

/** Lists the related records a deletion would also remove, e.g. ["3 friendships", "1 event"]. */
export function deletionImpact(db: Database, name: CollectionName, ids: number[]): string[] {
  const after = removeWithCascade(db, name, ids);
  return (Object.keys(LABELS) as CollectionName[])
    .filter((k) => k !== name)
    .map((k) => [k, db[k].length - after[k].length] as const)
    .filter(([, diff]) => diff > 0)
    .map(([k, diff]) => pluralize(k, diff));
}

function nextId(rows: { id: number }[]) {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

// ── The external store ──────────────────────────────────────────────────────
let state: State = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** First browser read: localStorage, or freshly generated mock data. */
function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = {
    db: readJson<Database>(STORAGE_KEY) ?? generateMockDatabase(new Date()),
    session: readJson<Session>(SESSION_KEY) ?? DEFAULT_SESSION,
  };
}

function setState(next: State) {
  if (next.db !== state.db && next.db) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.db));
  if (next.session !== state.session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(next.session));
  state = next;
  listeners.forEach((l) => l());
}

function updateDb(fn: (db: Database) => Database) {
  ensureLoaded();
  if (state.db) setState({ ...state, db: fn(state.db) });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  ensureLoaded();
  return state;
}

const getServerSnapshot = () => SERVER_STATE;

// ── Actions (stable functions, safe to call from any event handler) ─────────
const actions = {
  create<K extends CollectionName>(name: K, data: Omit<Row<K>, "id">): Row<K> {
    ensureLoaded();
    if (!state.db) throw new Error("Data is not loaded yet");
    const rows = state.db[name] as Row<K>[];
    const created = { ...data, id: nextId(rows) } as Row<K>;
    updateDb((db) => ({ ...db, [name]: [...(db[name] as Row<K>[]), created] }));
    return created;
  },
  updateMany<K extends CollectionName>(name: K, ids: number[], patch: Partial<Row<K>>) {
    const target = new Set(ids);
    updateDb((db) => ({ ...db, [name]: (db[name] as Row<K>[]).map((r) => (target.has(r.id) ? { ...r, ...patch } : r)) }));
  },
  update<K extends CollectionName>(name: K, id: number, patch: Partial<Row<K>>) {
    actions.updateMany(name, [id], patch);
  },
  remove(name: CollectionName, ids: number[]) {
    updateDb((db) => removeWithCascade(db, name, ids));
  },
  resetData() {
    ensureLoaded();
    setState({ ...state, db: generateMockDatabase(new Date()) });
  },
  setSession(patch: Partial<Session>) {
    ensureLoaded();
    setState({ ...state, session: { ...state.session, ...patch } });
  },
};

export function useStore() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => ({ ...snapshot, ...actions }), [snapshot]);
}
