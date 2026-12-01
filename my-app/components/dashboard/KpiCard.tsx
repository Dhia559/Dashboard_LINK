import { type LucideIcon } from "lucide-react";
import { DeltaPill } from "@/components/shared/status-badge";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * One cell of the KPI strip. Selecting it switches the chart below,
 * so it's a toggle button rather than a plain card.
 */
export function KpiCard({
  label,
  icon: Icon,
  value,
  previous,
  selected,
  onSelect,
}: {
  label: string;
  icon: LucideIcon;
  value: number;
  previous: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-3 px-5 py-5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
        selected ? "bg-muted" : "bg-card hover:bg-muted/50",
      )}
    >
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </span>
      <span className="flex items-center justify-between gap-3">
        <span className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">{formatNumber(value)}</span>
        <DeltaPill current={value} previous={previous} />
      </span>
    </button>
  );
}

/** Small labelled figure used inside snapshot panels. */
export function MiniStat({ label, value, attention }: { label: string; value: number; attention?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tracking-tight tabular-nums", attention && value > 0 && "text-warning")}>{formatNumber(value)}</p>
    </div>
  );
}
