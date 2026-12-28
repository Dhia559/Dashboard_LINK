import { CheckCircle2, Circle, CircleDot, Clock, Globe, Lock, MinusCircle, ShieldCheck, UserPlus, XCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "neutral" | "info";

const TONES: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-destructive",
  neutral: "bg-neutral-soft text-muted-foreground",
  info: "bg-info-soft text-info",
};

const STATUS: Record<string, [string, Tone, LucideIcon]> = {
  ACCEPTED: ["Accepted", "success", CheckCircle2],
  PENDING: ["Pending", "warning", Clock],
  REFUSED: ["Refused", "danger", XCircle],
  DECLINED: ["Declined", "danger", XCircle],
  CANCELED: ["Canceled", "neutral", MinusCircle],
  CANCELLED: ["Canceled", "neutral", MinusCircle],
  REJECTED: ["Rejected", "danger", XCircle],
  ACTIVE: ["Active", "success", CheckCircle2],
  VERIFIED: ["Verified", "success", ShieldCheck],
  UNVERIFIED: ["Unverified", "warning", Clock],
  SUSPENDED: ["Suspended", "danger", XCircle],
  GOING: ["Going", "info", CircleDot],
  ATTENDED: ["Attended", "success", CheckCircle2],
  NO_SHOW: ["No-show", "danger", XCircle],
  CREATOR: ["Host", "neutral", ShieldCheck],
  INVITATION: ["Invitation", "neutral", UserPlus],
  REQUEST: ["Request", "neutral", Circle],
  ADMIN: ["Added by admin", "neutral", ShieldCheck],
};

export function statusLabel(status: string) {
  return STATUS[status]?.[0] ?? status;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const [label, tone, Icon] = STATUS[status] ?? [status, "neutral" as Tone, Circle];
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap", TONES[tone], className)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

export function VisibilityBadge({ visibility }: { visibility: "PUBLIC" | "PRIVATE" }) {
  const isPublic = visibility === "PUBLIC";
  const Icon = isPublic ? Globe : Lock;
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap",
        isPublic ? "bg-accent text-foreground" : "bg-neutral-soft text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {isPublic ? "Public" : "Private"}
    </span>
  );
}

/**
 * Change vs the previous period. Shows a percentage, or the absolute
 * difference when the previous period is too small for % to mean much.
 */
export function DeltaPill({ current, previous }: { current: number; previous: number }) {
  const diff = current - previous;
  const usePercent = previous >= 5;
  const value = usePercent ? (diff / previous) * 100 : diff;
  const up = value >= 0;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium tabular-nums", up ? "bg-success-soft text-success" : "bg-danger-soft text-destructive")}>
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <circle cx="6" cy="6" r="6" fill="currentColor" />
        <path d={up ? "M6 3.2 8.6 6.4H3.4Z" : "M6 8.8 3.4 5.6h5.2Z"} fill="var(--background)" />
      </svg>
      <span className="sr-only">{up ? "Up" : "Down"}</span>
      {usePercent ? `${Math.abs(value).toFixed(1)}%` : `${up ? "+" : "−"}${Math.abs(value)}`}
      <span className="sr-only"> compared with the previous period</span>
    </span>
  );
}
