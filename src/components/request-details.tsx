import {
  PriorityBadge,
  StatusBadge,
  TeamBadge,
} from "@/components/request-badges";
import type { StoredRequest } from "@/lib/requests/store";

/** Shows every field of one request, with badges for team, priority and status. */
export function RequestDetails({ request }: { request: StoredRequest }) {
  return (
    <article className="mt-8 grid gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <TeamBadge team={request.team} />
        <PriorityBadge priority={request.priority} />
        <StatusBadge status={request.status} />
      </div>

      <dl className="grid gap-4 sm:grid-cols-[max-content_1fr] sm:gap-x-8">
        <dt className="text-sm font-medium text-muted-foreground">Details</dt>
        <dd className="text-sm leading-6 whitespace-pre-wrap">
          {request.details}
        </dd>

        <dt className="text-sm font-medium text-muted-foreground">Filed</dt>
        <dd className="text-sm">
          <time dateTime={request.createdAt}>{request.createdAt}</time>
        </dd>

        <dt className="text-sm font-medium text-muted-foreground">
          Request ID
        </dt>
        <dd className="font-mono text-sm break-all">{request.id}</dd>
      </dl>
    </article>
  );
}
