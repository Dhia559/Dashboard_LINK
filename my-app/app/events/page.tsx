import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/states";
import { EventsView } from "@/components/views/events-view";

export const metadata: Metadata = { title: "Events" };

// The view reads URL state (search params or route params) on the client,
// so it renders inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventsView />
    </Suspense>
  );
}
