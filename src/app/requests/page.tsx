import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { RequestsTable } from "@/components/requests-table";
import { listRequestsNewestFirst } from "@/lib/requests/service";

export default function RequestsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Requests</h1>
        <Link
          href="/requests/new"
          className="text-sm font-medium underline underline-offset-4"
        >
          New request
        </Link>
      </div>

      <Suspense
        fallback={<p className="mt-8 text-sm text-muted-foreground">Loading…</p>}
      >
        <RequestList />
      </Suspense>
    </main>
  );
}

async function RequestList() {
  // Read the in-memory store per request instead of prerendering it at build.
  await connection();
  return <RequestsTable requests={listRequestsNewestFirst()} />;
}
