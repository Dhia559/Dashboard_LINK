"use client";

// Recharts draws in the browser, so these are Client Components.

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented } from "@/components/shared/segmented";
import { formatNumber } from "@/lib/format";
import { growthSeries, type Granularity } from "@/lib/stats";

function ChartTooltip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-semibold tabular-nums">
        {formatNumber(payload[0].value)} {unit}
      </p>
    </div>
  );
}

/** Monochrome area chart: light line, soft fade underneath, dashed grid. */
export function AreaTrend({
  data,
  dataKey = "value",
  unit,
  height = 300,
  id,
}: {
  data: Record<string, string | number>[];
  dataKey?: string;
  unit: string;
  height?: number;
  id: string;
}) {
  return (
    <div style={{ height }} role="img" aria-label={`Chart of ${unit}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={`fade-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-fill)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--chart-fill)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 6" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} minTickGap={28} dy={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} width={40} />
          <Tooltip cursor={{ stroke: "var(--ring)", strokeDasharray: "3 3" }} content={<ChartTooltip unit={unit} />} />
          <Area type="monotone" dataKey={dataKey} stroke="var(--chart-line)" strokeWidth={1.75} fill={`url(#fade-${id})`} isAnimationActive={false} activeDot={{ r: 4, fill: "var(--chart-dot)", stroke: "var(--background)" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Tiny trend line for snapshot panels. */
export function Sparkline({ data, id }: { data: { label: string; value: number }[]; id: string }) {
  return (
    <div className="h-14" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-fill)" stopOpacity={0.2} />
              <stop offset="100%" stopColor="var(--chart-fill)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="value" stroke="var(--chart-line)" strokeWidth={1.5} fill={`url(#spark-${id})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const GRANULARITIES: { value: Granularity; label: string; period: string }[] = [
  { value: "daily", label: "Daily", period: "last 30 days" },
  { value: "weekly", label: "Weekly", period: "last 12 weeks" },
  { value: "monthly", label: "Monthly", period: "last 8 months" },
];

/** Growth card with daily / weekly / monthly and new / total switches. */
export function StatsChart({ title, dates, now, unit }: { title: string; dates: string[]; now: Date; unit: string; color?: string }) {
  const [granularity, setGranularity] = useState<Granularity>("daily");
  const [mode, setMode] = useState<"added" | "total">("added");
  const data = useMemo(() => growthSeries(dates, granularity, now), [dates, granularity, now]);
  const periodTotal = data.reduce((sum, d) => sum + d.added, 0);
  const period = GRANULARITIES.find((g) => g.value === granularity)!.period;

  return (
    <section aria-label={title} className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm text-muted-foreground">{title}</h2>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
            {formatNumber(periodTotal)}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              new {unit} in the {period}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented size="sm" label="Show" value={mode} onChange={setMode} options={[{ value: "added", label: "New" }, { value: "total", label: "Total" }]} />
          <Segmented size="sm" label="Period" value={granularity} onChange={setGranularity} options={GRANULARITIES} />
        </div>
      </div>
      <div className="mt-5">
        <AreaTrend id={unit.replace(/\s/g, "-")} data={data as unknown as Record<string, string | number>[]} dataKey={mode} unit={mode === "added" ? `new ${unit}` : `${unit} in total`} height={260} />
      </div>
    </section>
  );
}
