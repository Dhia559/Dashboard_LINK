import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/states";
import { UserDetailView } from "@/components/views/user-detail-view";

export const metadata: Metadata = { title: "User profile" };

// The id is read on the client with useParams(), inside a Suspense boundary.
export default function UserDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UserDetailView />
    </Suspense>
  );
}
