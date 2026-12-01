"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Activity, CalendarDays, Download, Handshake, Mail, MoreHorizontal, RotateCcw, Settings, UserPlus, Users, VenusAndMars } from "lucide-react";
import { toast } from "sonner";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { SemiDonut } from "@/components/dashboard/GenderChart";
import { KpiCard, MiniStat } from "@/components/dashboard/KpiCard";
import { Panel, PanelGroup, RecentTable } from "@/components/dashboard/RecentTable";
import { AreaTrend, Sparkline } from "@/components/dashboard/StatsChart";
import { exportDatabase } from "@/components/layout/account";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RecordId } from "@/components/shared/data-table";
import { Segmented } from "@/components/shared/segmented";
import { PageSkeleton } from "@/components/shared/states";
import { StatusBadge, VisibilityBadge } from "@/components/shared/status-badge";
import { ConnectionPair, UserCell } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDateTime, fullName, relativeTime } from "@/lib/format";
import { activityFeed, computeOverview, RANGES, rangeSeries, type RangeKey } from "@/lib/stats";
import { useData } from "@/lib/use-data";

type MetricKey = "users" | "friendships" | "events" | "invitations";

const METRICS: { key: MetricKey; label: string; unit: string; totalUnit: string; chartTitle: string; icon: typeof Users }[] = [
  { key: "users", label: "New users", unit: "new users", totalUnit: "users in total", chartTitle: "Total registered users", icon: UserPlus },
  { key: "friendships", label: "Friend requests", unit: "friend requests", totalUnit: "friend requests in total", chartTitle: "Total friend requests", icon: Handshake },
  { key: "events", label: "Events created", unit: "events", totalUnit: "events in total", chartTitle: "Total events created", icon: CalendarDays },
  { key: "invitations", label: "Invitations sent", unit: "invitations", totalUnit: "invitations in total", chartTitle: "Total invitations sent", icon: Mail },
];

export function OverviewView() {
  const data = useData();
  const [range, setRange] = useState<RangeKey>("1m");
  const [metric, setMetric] = useState<MetricKey>("users");
  const [confirmReset, setConfirmReset] = useState(false);

  const derived = useMemo(() => {
    if (!data) return null;
    const { db, now } = data;
    const dates: Record<MetricKey, string[]> = {
      users: db.users.map((u) => u.createdAt),
      friendships: db.friendships.map((f) => f.createdAt),
      events: db.events.map((e) => e.createdAt),
      invitations: db.invitations.map((i) => i.createdAt),
    };
    const series = Object.fromEntries(METRICS.map((m) => [m.key, rangeSeries(dates[m.key], range, now)])) as Record<MetricKey, ReturnType<typeof rangeSeries>>;
    const byNewest = <T,>(rows: T[], key: (r: T) => string) => [...rows].sort((a, b) => key(b).localeCompare(key(a)));
    return {
      stats: computeOverview(db, now),
      series,
      userSpark: rangeSeries(dates.users, "1m", now).points,
      feed: activityFeed(db, 4),
      recentUsers: byNewest(db.users, (u) => u.createdAt).slice(0, 6),
      recentFriendships: byNewest(db.friendships, (f) => f.createdAt).slice(0, 6),
      recentEvents: byNewest(db.events, (e) => e.createdAt).slice(0, 6),
    };
  }, [data, range]);

  if (!data || !derived) return <PageSkeleton />;
  const { db, look, now, resetData } = data;
  const { stats, series } = derived;
  const active = METRICS.find((m) => m.key === metric)!;
  const rangeLabel = RANGES.find((r) => r.value === range)!.label.toLowerCase();

  const downloadReport = () => {
    const lines = [
      ["Metric", "Value"],
      ["Total registered users", stats.users.total],
      ["New users today", stats.users.today],
      ["New users (last 7 days)", stats.users.week],
      ["New users (last 30 days)", stats.users.month],
      ["Accepted friendships", stats.friendships.total],
      ["Friend requests today", stats.friendships.today],
      ["Friend requests (last 7 days)", stats.friendships.week],
      ["Pending friend requests", stats.friendships.pending],
      ["Total events", stats.events.total],
      ["Public events", stats.events.public],
      ["Private events", stats.events.private],
      ["Total invitations", stats.invitations.total],
      ["Pending invitations", stats.invitations.pending],
      ["Participation records", stats.participations.total],
      ["Pending event requests", stats.requests.pending],
      ...METRICS.map((m) => [`${m.label} (${rangeLabel})`, series[m.key].total]),
    ];
    const blob = new Blob([lines.map((l) => l.join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `link-report-${now.toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  const statusCounts = (["ACCEPTED", "PENDING", "REFUSED", "CANCELED"] as const).map((s) => ({
    label: s[0] + s.slice(1).toLowerCase(),
    value: db.friendships.filter((f) => f.status === s).length,
  }));

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Overview</h1>

      {/* Range + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Time range" value={range} onChange={setRange} options={RANGES} />
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-10 px-4" onClick={downloadReport}>
            <Download /> Download report
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="size-10">
                <MoreHorizontal />
                <span className="sr-only">More actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                onSelect={() => {
                  exportDatabase(db);
                  toast.success("Data exported");
                }}
              >
                <Download /> Export all data (JSON)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
                <RotateCcw /> Reset demo data
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings /> Settings
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* KPI strip + chart */}
      <section aria-label="Activity" className="overflow-hidden rounded-xl border bg-card">
        <div className="grid gap-px border-b bg-border sm:grid-cols-2 xl:grid-cols-4">
          {METRICS.map((m) => (
            <KpiCard key={m.key} label={m.label} icon={m.icon} value={series[m.key].total} previous={series[m.key].previous} selected={metric === m.key} onSelect={() => setMetric(m.key)} />
          ))}
        </div>
        <div className="px-3 pt-6 pb-4 sm:px-5">
          <div className="mb-2 flex items-baseline justify-between px-1">
            <p className="text-sm text-muted-foreground">{active.chartTitle}</p>
          </div>
          <AreaTrend id="overview" data={series[metric].points} dataKey="total" unit={active.totalUnit} height={300} />
        </div>
      </section>

      {/* Snapshot row 1 */}
      <PanelGroup className="lg:grid-cols-3">
        <Panel icon={Handshake} title="Friendship status" href="/friendships">
          <SemiDonut segments={statusCounts} unit="friend requests" />
          <div className="mt-6 grid grid-cols-3 gap-4 border-t pt-5">
            <MiniStat label="Today" value={stats.friendships.today} />
            <MiniStat label="Last 7 days" value={stats.friendships.week} />
            <MiniStat label="Pending" value={stats.friendships.pending} attention />
          </div>
        </Panel>
        <Panel icon={Users} title="Registered users" href="/users" linkLabel="View users">
          <p className="text-[32px] leading-none font-semibold tracking-tight tabular-nums">{stats.users.total}</p>
          <p className="mt-2 text-sm text-muted-foreground">people with a LINK account</p>
          <div className="my-4">
            <Sparkline id="users" data={derived.userSpark} />
          </div>
          <div className="mt-auto grid grid-cols-3 gap-4 border-t pt-5">
            <MiniStat label="Today" value={stats.users.today} />
            <MiniStat label="Last 7 days" value={stats.users.week} />
            <MiniStat label="Last 30 days" value={stats.users.month} />
          </div>
        </Panel>
        <Panel icon={CalendarDays} title="Events snapshot" href="/events" linkLabel="View events">
          <div className="grid grid-cols-3 gap-4">
            <MiniStat label="Total" value={stats.events.total} />
            <MiniStat label="Public" value={stats.events.public} />
            <MiniStat label="Private" value={stats.events.private} />
          </div>
          <div className="mt-auto grid grid-cols-3 gap-4 border-t pt-5">
            <MiniStat label="Upcoming" value={stats.events.upcoming} />
            <MiniStat label="Requests" value={stats.requests.total} />
            <MiniStat label="Waiting" value={stats.requests.pending} attention />
          </div>
        </Panel>
      </PanelGroup>

      {/* Snapshot row 2 */}
      <PanelGroup className="lg:grid-cols-3">
        <Panel icon={VenusAndMars} title="Gender distribution" href="/users" linkLabel="View users">
          <SemiDonut
            unit="users"
            segments={[
              { label: "Women", value: db.users.filter((u) => u.gender === "FEMALE").length },
              { label: "Men", value: db.users.filter((u) => u.gender === "MALE").length },
            ]}
          />
        </Panel>
        <Panel icon={Mail} title="Engagement" href="/invitations" linkLabel="View invitations">
          <div className="grid grid-cols-2 gap-x-4 gap-y-6">
            <MiniStat label="Invitations sent" value={stats.invitations.total} />
            <MiniStat label="Invitations waiting" value={stats.invitations.pending} attention />
            <MiniStat label="Participation records" value={stats.participations.total} />
            <MiniStat label="Places saved" value={stats.places.total} />
          </div>
        </Panel>
        <Panel icon={Activity} title="Recent platform activity">
          <ActivityFeed items={derived.feed} now={now} />
        </Panel>
      </PanelGroup>

      {/* Recent records */}
      <RecentTable
        icon={UserPlus}
        title="Recent registrations"
        href="/users"
        head={[{ label: "ID" }, { label: "User" }, { label: "Email", className: "hidden md:table-cell" }, { label: "Gender", className: "hidden lg:table-cell" }, { label: "Joined" }, { label: "Status" }]}
      >
        {derived.recentUsers.map((u) => (
          <tr key={u.id} className="hover:bg-muted/40">
            <td>
              <RecordId id={u.id} />
            </td>
            <td>
              <UserCell user={u} />
            </td>
            <td className="hidden text-muted-foreground md:table-cell">{u.email}</td>
            <td className="hidden lg:table-cell">{u.gender === "FEMALE" ? "Female" : "Male"}</td>
            <td className="text-muted-foreground">{relativeTime(u.createdAt, now)}</td>
            <td>
              <StatusBadge status={u.status} />
            </td>
          </tr>
        ))}
      </RecentTable>

      <div className="grid gap-6 xl:grid-cols-2">
        <RecentTable icon={Handshake} title="Recent friendship activity" href="/friendships" head={[{ label: "People" }, { label: "When", className: "hidden sm:table-cell" }, { label: "Status" }]}>
          {derived.recentFriendships.map((f) => {
            const a = look.user(f.requesterId);
            const b = look.user(f.requesterId === f.user1Id ? f.user2Id : f.user1Id);
            return (
              <tr key={f.id} className="hover:bg-muted/40">
                <td>
                  <Link href={`/friendships?focus=${f.id}`} className="flex items-center gap-3 hover:underline">
                    <ConnectionPair a={a} b={b} size="xs" />
                    <span className="font-medium">
                      {fullName(a)} <span className="font-normal text-muted-foreground">to</span> {fullName(b)}
                    </span>
                  </Link>
                </td>
                <td className="hidden text-muted-foreground sm:table-cell">{relativeTime(f.createdAt, now)}</td>
                <td>
                  <StatusBadge status={f.status} />
                </td>
              </tr>
            );
          })}
        </RecentTable>
        <RecentTable icon={CalendarDays} title="Recent events" href="/events" head={[{ label: "Event" }, { label: "Date", className: "hidden sm:table-cell" }, { label: "Visibility" }]}>
          {derived.recentEvents.map((e) => (
            <tr key={e.id} className="hover:bg-muted/40">
              <td>
                <Link href={`/events/${e.id}`} className="block hover:underline">
                  <span className="block font-medium">{e.name}</span>
                  <span className="block text-xs text-muted-foreground">{look.place(e.placeId)?.name ?? "No place set"}</span>
                </Link>
              </td>
              <td className="hidden text-muted-foreground sm:table-cell">{formatDateTime(e.eventDate)}</td>
              <td>
                <VisibilityBadge visibility={e.visibility} />
              </td>
            </tr>
          ))}
        </RecentTable>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset all demo data?"
        description="Your changes are discarded and a fresh set of mock users, friendships and events is generated for today."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetData();
          toast.success("Demo data reset");
        }}
      />
    </div>
  );
}
