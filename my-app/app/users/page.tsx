import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/states";
import { UsersView } from "@/components/views/users-view";

export const metadata: Metadata = { title: "Users" };

// UsersView reads ?joined=… with useSearchParams, so it needs a Suspense boundary.
export default function UsersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UsersView />
    </Suspense>
  );
}
