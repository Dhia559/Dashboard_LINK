import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Event" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <p className="mt-2 text-sm text-muted-foreground">
        The backend has no `GET /api/events/{"{id}"}` route. Events are listed per place.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">Requested id: {id}</p>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Event</h1>
      <Suspense fallback={<p className="mt-2 text-sm text-muted-foreground">Loading…</p>}>
        <Detail params={params} />
      </Suspense>
      <Link href="/events" className="mt-4 inline-block text-sm underline">
        Back to events
      </Link>
    </main>
  );
}
