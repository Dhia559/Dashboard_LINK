import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** A panel inside a divided card: icon + title, a link on the right, content below. */
export function Panel({
  icon: Icon,
  title,
  href,
  linkLabel = "More details",
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col p-5", className)}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm text-foreground/85">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          {title}
        </h2>
        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 rounded text-sm text-foreground/80 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {linkLabel}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

/** Card that splits its panels with hairline dividers, like one instrument cluster. */
export function PanelGroup({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("grid divide-y overflow-hidden rounded-xl border bg-card lg:divide-x lg:divide-y-0", className)}>{children}</div>
  );
}

/** Simple table for "recent" lists on the overview. */
export function RecentTable({
  icon: Icon,
  title,
  href,
  head,
  children,
}: {
  icon: LucideIcon;
  title: string;
  href: string;
  head: { label: string; className?: string }[];
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          {title}
        </h2>
        <Link href={href} className="inline-flex items-center gap-1 rounded text-sm text-foreground/80 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          View all <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              {head.map((h) => (
                <th key={h.label} scope="col" className={cn("h-11 px-5 text-left font-semibold whitespace-nowrap", h.className)}>
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_tr]:border-b [&_tr:last-child]:border-0 [&_td]:h-14 [&_td]:px-5 [&_td]:whitespace-nowrap">{children}</tbody>
        </table>
      </div>
    </section>
  );
}
