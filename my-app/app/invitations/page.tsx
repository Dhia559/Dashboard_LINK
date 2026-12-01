import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/states";
import { ResponsesView } from "@/components/views/responses-view";

export const metadata: Metadata = { title: "Invitations" };

// The view reads URL state (search params or route params) on the client,
// so it renders inside a Suspense boundary.
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResponsesView kind="invitations" />
    </Suspense>
  );
}
