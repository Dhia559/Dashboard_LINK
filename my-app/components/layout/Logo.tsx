import Link from "next/link";
import { cn } from "@/lib/utils";

/** Two interlocking rings: the LINK mark. */
export function LinkMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="9" cy="12" r="5.25" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="15" cy="12" r="5.25" fill="none" stroke="currentColor" strokeWidth="2.2" strokeOpacity="0.55" />
    </svg>
  );
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 rounded-md text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <LinkMark className="size-6 shrink-0 text-orange" />
      <span className={cn("text-[15px] font-semibold tracking-tight", compact && "sr-only")}>LINK</span>
    </Link>
  );
}
