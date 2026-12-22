import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { RequestFilters } from "@/components/request-filters";
import { RequestsTable } from "@/components/requests-table";
import {
  hasRequestFilters,
  parseRequestFilters,
  type SearchParams,
} from "@/lib/requests/filters";
import { listRequestsNewestFirst } from "@/lib/requests/service";

export default function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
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
        fallback={
          <p className="mt-8 text-sm text-muted-foreground">Loading…</p>
        }
      >
        <RequestList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RequestList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // Read the in-memory store per request instead of prerendering it at build.
  await connection();
  // Invalid or unknown filter values are dropped, so the list falls back to
  // unfiltered rather than erroring.
  const filters = parseRequestFilters(await searchParams);
  return (
    <>
      <RequestFilters filters={filters} />
      <RequestsTable
        requests={listRequestsNewestFirst(filters)}
        filtered={hasRequestFilters(filters)}
      />
    </>
  );
}
