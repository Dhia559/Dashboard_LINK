import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

/** Shown while the store loads from localStorage, and as Suspense fallback. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function RecordNotFound({ what, backHref, backLabel }: { what: string; backHref: string; backLabel: string }) {
  return (
    <div className="rounded-xl border bg-card">
      <EmptyState
        title={`This ${what} doesn't exist`}
        description={`It may have been deleted. Check the ${backLabel.toLowerCase()} list for the current records.`}
        action={
          <Button asChild variant="outline">
            <Link href={backHref}>Go to {backLabel}</Link>
          </Button>
        }
      />
    </div>
  );
}
