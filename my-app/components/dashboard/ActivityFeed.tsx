import Link from "next/link";
import { CalendarDays, Handshake, Inbox, Mail, MapPin, UserPlus, type LucideIcon } from "lucide-react";
import { relativeTime } from "@/lib/format";
import type { Activity, ActivityKind } from "@/lib/stats";

const ICONS: Record<ActivityKind, LucideIcon> = {
  user: UserPlus,
  friendship: Handshake,
  event: CalendarDays,
  place: MapPin,
  invitation: Mail,
  request: Inbox,
};

/** Chronological feed of what happened on the platform. */
export function ActivityFeed({ items, now }: { items: Activity[]; now: Date }) {
  return (
    <ol className="-my-1 space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        return (
          <li key={item.id}>
            <Link href={item.href} className="flex gap-3 rounded-md px-1 py-1.5 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border text-muted-foreground">
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm leading-snug text-foreground/90">{item.text}</span>
                <time dateTime={item.at} className="mt-0.5 block text-xs text-muted-foreground">
                  {relativeTime(item.at, now)}
                </time>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
