import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RequestDetails } from "@/components/request-details";
import { RequestStatusActions } from "@/components/request-status-actions";
import { getRequest } from "@/lib/requests/service";

// The lookup depends on per-request data, so opt out of the instant-navigation
// check. An unknown ID renders the 404 UI with `noindex`, but its HTTP status
// is 200 because streamed responses always start with 200.
export const instant = false;

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Read the in-memory store per request instead of prerendering it at build.
  await connection();

  const request = getRequest(id);
  if (!request) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link
        href="/requests"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to requests
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        {request.title}
      </h1>
      <RequestDetails request={request} />

      <section className="mt-8">
        <h2 className="text-sm font-medium">Change status</h2>
        <div className="mt-3">
          <RequestStatusActions request={request} />
        </div>
      </section>
    </main>
  );
}
