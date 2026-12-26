import { Badge } from "@/components/ui/badge";
import {
  REQUEST_PRIORITY_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_TEAM_LABELS,
  type Request,
} from "@/lib/request-model";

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

export function TeamBadge({ team }: { team: Request["team"] }) {
  return <Badge variant="outline">{REQUEST_TEAM_LABELS[team]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Request["priority"] }) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]}>
      {REQUEST_PRIORITY_LABELS[priority]}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: Request["status"] }) {
  return (
    <Badge variant={STATUS_VARIANT[status]}>
      {REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}
