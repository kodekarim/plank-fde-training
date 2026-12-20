import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listRequests } from "@/lib/requests/service";

export default function RequestsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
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
        <RequestList />
      </Suspense>
    </main>
  );
}

async function RequestList() {
  // Read the in-memory store per request instead of prerendering it at build.
  await connection();
  const requests = listRequests();

  if (requests.length === 0) {
    return (
      <p className="mt-8 text-sm text-muted-foreground">No requests yet.</p>
    );
  }

  return (
    <ul className="mt-8 grid gap-4">
      {requests.map((request) => (
        <li key={request.id} className="rounded-lg border p-4">
          <p className="font-medium">{request.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {request.team} · {request.priority} priority
          </p>
          <p className="mt-2 text-sm whitespace-pre-wrap">{request.details}</p>
        </li>
      ))}
    </ul>
  );
}
