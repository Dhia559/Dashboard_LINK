import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "User" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <p className="mt-2 text-sm text-muted-foreground">The backend has no `GET /api/users/{"{id}"}` route. Use Search on /users.</p>
      <p className="mt-2 text-sm text-muted-foreground">Requested id: {id}</p>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">User</h1>
      <Suspense fallback={<p className="mt-2 text-sm text-muted-foreground">Loading…</p>}>
        <Detail params={params} />
      </Suspense>
      <Link href="/users" className="mt-4 inline-block text-sm underline">
        Back to users
      </Link>
    </main>
  );
}
