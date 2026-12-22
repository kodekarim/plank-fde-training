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
import type { StoredRequest } from "@/lib/requests/store";
import type { Request } from "@/lib/requests/schema";

export const PRIORITY_VARIANT: Record<
  Request["priority"],
  "secondary" | "default" | "destructive"
> = {
  low: "secondary",
  medium: "default",
  high: "destructive",
};

export const STATUS_VARIANT: Record<
  Request["status"],
  "outline" | "secondary" | "default"
> = {
  open: "outline",
  in_progress: "secondary",
  done: "default",
};

export function label(value: string): string {
  return value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}

/**
 * Lists requests in the order given. Renders an empty state with a link to
 * the intake form when there are none.
 */
export function RequestsTable({ requests }: { requests: StoredRequest[] }) {
  if (requests.length === 0) {
    return (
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
