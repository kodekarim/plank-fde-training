import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { RequestStatusActions } from "@/components/request-status-actions";
import {
  label,
  PRIORITY_VARIANT,
  STATUS_VARIANT,
} from "@/components/requests-table";
import { getRequest } from "@/lib/requests/service";

// The lookup depends on per-request data, so opt out of the instant-navigation
// check. A missing request renders the 404 UI with `noindex`, but its HTTP
// status is 200 because streamed responses always start with 200.
export const instant = false;

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Read the in-memory store per request instead of prerendering it at build.
  await connection();
  const { id } = await params;
  const request = getRequest(id);
  if (!request) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link
        href="/requests"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to requests
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        {request.title}
      </h1>

      <dl className="mt-6 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-3 text-sm">
        <dt className="text-muted-foreground">Team</dt>
        <dd>{label(request.team)}</dd>
        <dt className="text-muted-foreground">Priority</dt>
        <dd>
          <Badge variant={PRIORITY_VARIANT[request.priority]}>
            {label(request.priority)}
          </Badge>
        </dd>
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <Badge variant={STATUS_VARIANT[request.status]}>
            {label(request.status)}
          </Badge>
        </dd>
        <dt className="text-muted-foreground">Filed</dt>
        <dd>{request.createdAt.slice(0, 10)}</dd>
      </dl>

      <section className="mt-8">
        <h2 className="text-sm font-medium">Details</h2>
        <p className="mt-2 text-sm whitespace-pre-wrap">{request.details}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-medium">Change status</h2>
        <div className="mt-3">
          <RequestStatusActions request={request} />
        </div>
      </section>
    </main>
  );
}
