"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { formatNumber } from "@/lib/format";

export interface DonutSegment {
  label: string;
  value: number;
}

// Greys from strongest to faintest; the values flip between light and dark themes.
const SHADES = ["var(--donut-1)", "var(--donut-2)", "var(--donut-3)", "var(--donut-4)"];

/** Half donut with a legend, e.g. friendship statuses or gender split. */
export function SemiDonut({ segments, unit }: { segments: DonutSegment[]; unit: string }) {
  const total = segments.reduce((n, s) => n + s.value, 0);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
      <div
        className="relative h-[96px] w-[176px] shrink-0"
        role="img"
        aria-label={segments.map((s) => `${s.label}: ${s.value} (${pct(s.value)}%)`).join(", ")}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segments}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius="125%"
              outerRadius="180%"
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {segments.map((s, i) => (
                <Cell key={s.label} fill={SHADES[i % SHADES.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <p className="text-2xl leading-none font-semibold tabular-nums">{formatNumber(total)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{unit}</p>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center gap-3 text-sm">
            <span aria-hidden="true" className="h-4 w-1 rounded-full" style={{ backgroundColor: SHADES[i % SHADES.length] }} />
            <span className="flex-1 truncate text-foreground/85">{s.label}</span>
            <span className="font-semibold tabular-nums">{formatNumber(s.value)}</span>
            <span className="w-8 text-right text-xs text-muted-foreground tabular-nums">{pct(s.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
