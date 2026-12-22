import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatLabel as label } from "@/lib/utils";
import type { StoredRequest } from "@/lib/requests/store";
import type { Request } from "@/lib/requests/schema";

const PRIORITY_VARIANT: Record<
  Request["priority"],
  "secondary" | "default" | "destructive"
> = {
  low: "secondary",
  medium: "default",
  high: "destructive",
};

const STATUS_VARIANT: Record<
  Request["status"],
  "outline" | "secondary" | "default"
> = {
  open: "outline",
  in_progress: "secondary",
  done: "default",
};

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
              {request.title}
            </TableCell>
            <TableCell>{label(request.team)}</TableCell>
            <TableCell>
              <Badge variant={PRIORITY_VARIANT[request.priority]}>
                {label(request.priority)}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANT[request.status]}>
                {label(request.status)}
              </Badge>
            </TableCell>
            <TableCell>{request.createdAt.slice(0, 10)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
