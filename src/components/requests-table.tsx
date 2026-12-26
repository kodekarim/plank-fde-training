import Link from "next/link";
import { PriorityBadge, StatusBadge } from "@/components/request-badges";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { REQUEST_TEAM_LABELS, type StoredRequest } from "@/lib/request-model";

/**
 * Lists requests in the order given. When there are none, shows an empty
 * state: a link to the intake form, or a link to clear filters when `filtered`
 * is set.
 */
export function RequestsTable({
  requests,
  filtered = false,
}: {
  requests: StoredRequest[];
  filtered?: boolean;
}) {
  if (requests.length === 0) {
    return filtered ? (
      <div className="mt-8 grid justify-items-start gap-4 rounded-lg border border-dashed p-8">
        <p className="text-sm text-muted-foreground">
          No requests match these filters.
        </p>
        <Link
          href="/requests"
          className={buttonVariants({ variant: "outline" })}
        >
          Clear filters
        </Link>
      </div>
    ) : (
      <div className="mt-8 grid justify-items-start gap-4 rounded-lg border border-dashed p-8">
        <p className="text-sm text-muted-foreground">No requests yet.</p>
        <Link href="/requests/new" className={buttonVariants()}>
          File a request
        </Link>
      </div>
    );
  }

  return (
    <Table className="mt-8">
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Team</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Filed</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((request) => (
          <TableRow key={request.id}>
            <TableCell className="font-medium whitespace-normal">
              <Link
                href={`/requests/${request.id}`}
                className="underline-offset-4 hover:underline"
              >
                {request.title}
              </Link>
            </TableCell>
            <TableCell>{REQUEST_TEAM_LABELS[request.team]}</TableCell>
            <TableCell>
              <PriorityBadge priority={request.priority} />
            </TableCell>
            <TableCell>
              <StatusBadge status={request.status} />
            </TableCell>
            <TableCell>{request.createdAt.slice(0, 10)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
