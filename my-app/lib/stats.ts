// Statistics derived from the mock database. Nothing here is hard-coded:
// every number on the overview is computed from the records themselves.

import { fullName } from "./format";
import type { Database, Event, Place, User } from "./types";

const DAY = 86_400_000;

export function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
/** Weeks start on Monday. */
export function startOfWeek(d: Date) {
  const x = startOfDay(d);
  const shift = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - shift);
  return x;
}
export function startOfMonth(d: Date) {
  const x = startOfDay(d);
  x.setDate(1);
  return x;
}

/** Start of the rolling window that includes today and the previous n-1 days. */
export function lastDays(now: Date, n: number) {
  return new Date(startOfDay(now).getTime() - (n - 1) * DAY);
}

const since = (dates: string[], from: Date) => dates.filter((d) => Date.parse(d) >= from.getTime()).length;

// ── Lookups ─────────────────────────────────────────────────────────────────
export interface Lookup {
  user: (id: number) => User | undefined;
  event: (id: number) => Event | undefined;
  place: (id: number | null) => Place | undefined;
}

export function buildLookup(db: Database): Lookup {
  const users = new Map(db.users.map((u) => [u.id, u]));
  const events = new Map(db.events.map((e) => [e.id, e]));
  const places = new Map(db.places.map((p) => [p.id, p]));
  return {
    user: (id) => users.get(id),
    event: (id) => events.get(id),
    place: (id) => (id === null ? undefined : places.get(id)),
  };
}

// ── Overview numbers ────────────────────────────────────────────────────────
export function computeOverview(db: Database, now: Date) {
  // "This week" / "this month" are rolling windows (last 7 / 30 days), so the
  // numbers stay meaningful on a Monday or on the 1st of the month.
  const today = startOfDay(now);
  const week = lastDays(now, 7);
  const month = lastDays(now, 30);
  const userDates = db.users.map((u) => u.createdAt);
  const accepted = db.friendships.filter((f) => f.status === "ACCEPTED");
  const friendshipDates = db.friendships.map((f) => f.createdAt);

  return {
    users: {
      total: db.users.length,
      today: since(userDates, today),
      week: since(userDates, week),
      month: since(userDates, month),
    },
    friendships: {
      total: accepted.length,
      today: since(friendshipDates, today),
      week: since(friendshipDates, week),
      pending: db.friendships.filter((f) => f.status === "PENDING").length,
    },
    events: {
      total: db.events.length,
      public: db.events.filter((e) => e.visibility === "PUBLIC").length,
      private: db.events.filter((e) => e.visibility === "PRIVATE").length,
      upcoming: db.events.filter((e) => Date.parse(e.eventDate) >= now.getTime()).length,
    },
    invitations: {
      total: db.invitations.length,
      pending: db.invitations.filter((i) => i.status === "PENDING").length,
    },
    participations: { total: db.participations.length },
    requests: {
      total: db.requests.length,
      pending: db.requests.filter((r) => r.status === "PENDING").length,
    },
    places: { total: db.places.length },
  };
}
export type Overview = ReturnType<typeof computeOverview>;

// ── Growth series for charts ────────────────────────────────────────────────
export type Granularity = "daily" | "weekly" | "monthly";

export interface GrowthPoint {
  label: string;
  added: number;
  total: number;
}

const dayLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit" });

export function growthSeries(dates: string[], granularity: Granularity, now: Date): GrowthPoint[] {
  const times = dates.map((d) => Date.parse(d)).sort((a, b) => a - b);
  const buckets: { start: Date; end: Date; label: string }[] = [];

  if (granularity === "daily") {
    const today = startOfDay(now);
    for (let i = 29; i >= 0; i--) {
      const start = new Date(today.getTime() - i * DAY);
      buckets.push({ start, end: new Date(start.getTime() + DAY), label: dayLabel.format(start) });
    }
  } else if (granularity === "weekly") {
    const week = startOfWeek(now);
    for (let i = 11; i >= 0; i--) {
      const start = new Date(week.getTime() - i * 7 * DAY);
      buckets.push({ start, end: new Date(start.getTime() + 7 * DAY), label: dayLabel.format(start) });
    }
  } else {
    const month = startOfMonth(now);
    for (let i = 7; i >= 0; i--) {
      const start = new Date(month.getFullYear(), month.getMonth() - i, 1);
      const end = new Date(month.getFullYear(), month.getMonth() - i + 1, 1);
      buckets.push({ start, end, label: monthLabel.format(start) });
    }
  }

  return buckets.map(({ start, end, label }) => ({
    label,
    added: times.filter((t) => t >= start.getTime() && t < end.getTime()).length,
    total: times.filter((t) => t < end.getTime()).length,
  }));
}

// ── Per-user aggregates ─────────────────────────────────────────────────────
export function userAggregates(db: Database) {
  const friends = new Map<number, number>();
  const eventsCreated = new Map<number, number>();
  for (const f of db.friendships) {
    if (f.status !== "ACCEPTED") continue;
    friends.set(f.user1Id, (friends.get(f.user1Id) ?? 0) + 1);
    friends.set(f.user2Id, (friends.get(f.user2Id) ?? 0) + 1);
  }
  for (const e of db.events) eventsCreated.set(e.creatorId, (eventsCreated.get(e.creatorId) ?? 0) + 1);
  return {
    friends: (id: number) => friends.get(id) ?? 0,
    eventsCreated: (id: number) => eventsCreated.get(id) ?? 0,
  };
}

// ── Activity feed (derived from record timestamps) ──────────────────────────
export type ActivityKind = "user" | "friendship" | "event" | "place" | "invitation" | "request";

export interface Activity {
  id: string;
  kind: ActivityKind;
  at: string;
  text: string;
  href: string;
}

export function activityFeed(db: Database, limit = 12): Activity[] {
  const look = buildLookup(db);
  const name = (id: number) => fullName(look.user(id));
  const items: Activity[] = [];

  for (const u of db.users)
    items.push({ id: `u${u.id}`, kind: "user", at: u.createdAt, text: `${fullName(u)} created an account`, href: `/users/${u.id}` });

  for (const f of db.friendships) {
    const other = f.requesterId === f.user1Id ? f.user2Id : f.user1Id;
    items.push({ id: `f${f.id}`, kind: "friendship", at: f.createdAt, text: `${name(f.requesterId)} sent a friend request to ${name(other)}`, href: `/friendships?focus=${f.id}` });
    if (f.status === "ACCEPTED" && f.respondedAt)
      items.push({ id: `fa${f.id}`, kind: "friendship", at: f.respondedAt, text: `${name(other)} and ${name(f.requesterId)} are now friends`, href: `/friendships?focus=${f.id}` });
  }

  for (const e of db.events)
    items.push({ id: `e${e.id}`, kind: "event", at: e.createdAt, text: `${name(e.creatorId)} created the event “${e.name}”`, href: `/events/${e.id}` });

  for (const p of db.places)
    items.push({ id: `p${p.id}`, kind: "place", at: p.createdAt, text: `${name(p.ownerId)} added the place ${p.name}`, href: `/places?focus=${p.id}` });

  for (const i of db.invitations) {
    const ev = look.event(i.eventId);
    items.push({ id: `i${i.id}`, kind: "invitation", at: i.createdAt, text: `${name(i.senderId)} invited ${name(i.receiverId)} to ${ev?.name ?? "an event"}`, href: `/invitations?focus=${i.id}` });
  }

  for (const r of db.requests) {
    const ev = look.event(r.eventId);
    items.push({ id: `r${r.id}`, kind: "request", at: r.requestedAt, text: `${name(r.userId)} asked to join ${ev?.name ?? "an event"}`, href: `/requests?focus=${r.id}` });
  }

  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

// ── Range-based KPI series (overview) ───────────────────────────────────────
export type RangeKey = "7d" | "1m" | "3m" | "6m";

export const RANGES: { value: RangeKey; label: string; days: number; bucketDays: number }[] = [
  { value: "7d", label: "7 Days", days: 7, bucketDays: 1 },
  { value: "1m", label: "1 Month", days: 30, bucketDays: 1 },
  { value: "3m", label: "3 Months", days: 91, bucketDays: 7 },
  { value: "6m", label: "6 Months", days: 182, bucketDays: 7 },
];

export interface RangeSeries {
  /** `value` = new in that bucket, `total` = running total since the start of the range. */
  points: { label: string; value: number; total: number }[];
  total: number;
  previous: number;
}

/** Counts dates inside the selected range, bucketed for a chart, with change vs the previous period. */
export function rangeSeries(dates: string[], range: RangeKey, now: Date): RangeSeries {
  const { days, bucketDays } = RANGES.find((r) => r.value === range)!;
  const end = startOfDay(now).getTime() + DAY;
  const start = end - days * DAY;
  const prevStart = start - days * DAY;
  const times = dates.map((d) => Date.parse(d));

  const points: RangeSeries["points"] = [];
  let running = times.filter((x) => x < start).length;
  for (let t = start; t < end; t += bucketDays * DAY) {
    const bucketEnd = Math.min(t + bucketDays * DAY, end);
    const added = times.filter((x) => x >= t && x < bucketEnd).length;
    running += added;
    points.push({ label: dayLabel.format(new Date(t)), value: added, total: running });
  }
  const total = times.filter((x) => x >= start && x < end).length;
  const previous = times.filter((x) => x >= prevStart && x < start).length;
  return { points, total, previous };
}
