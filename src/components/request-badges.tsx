import { Badge } from "@/components/ui/badge";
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

/** Turns a snake_case enum value into a sentence-case label, e.g. `in_progress` → `In progress`. */
export function label(value: string): string {
  return value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}

export function TeamBadge({ team }: { team: Request["team"] }) {
  return <Badge variant="outline">{label(team)}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Request["priority"] }) {
  return <Badge variant={PRIORITY_VARIANT[priority]}>{label(priority)}</Badge>;
}

export function StatusBadge({ status }: { status: Request["status"] }) {
  return <Badge variant={STATUS_VARIANT[status]}>{label(status)}</Badge>;
}
