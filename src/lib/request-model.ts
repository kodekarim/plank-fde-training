import { z } from "zod";

export const REQUEST_TEAMS = ["operations", "finance", "support"] as const;
export const REQUEST_PRIORITIES = ["low", "medium", "high"] as const;
/**
 * Lifecycle values. Any status may be set from any other status; the request
 * detail page offers every status except the current one.
 */
export const REQUEST_STATUSES = ["open", "in_progress", "done"] as const;

export type RequestTeam = (typeof REQUEST_TEAMS)[number];
export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** Display labels for every enum value. */
export const REQUEST_TEAM_LABELS: Record<RequestTeam, string> = {
  operations: "Operations",
  finance: "Finance",
  support: "Support",
};
export const REQUEST_PRIORITY_LABELS: Record<RequestPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

export const requestStatusSchema = z.enum(REQUEST_STATUSES);

/**
 * A piece of work an employee files for a team.
 *
 * Strings are trimmed before validation, so whitespace-only values fail the
 * non-empty check.
 */
export const requestSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  details: z.string().trim().min(1, "Details are required"),
  team: z.enum(REQUEST_TEAMS, { error: "Choose a team" }),
  priority: z
    .enum(REQUEST_PRIORITIES, { error: "Choose a priority" })
    .default("low"),
  status: requestStatusSchema.default("open"),
});

/** Input shape accepted by `createRequest`; `priority` may be omitted. */
export type RequestInput = z.input<typeof requestSchema>;

/** Validated request with defaults applied. */
export type Request = z.output<typeof requestSchema>;

/**
 * A request as read from the database. Every row is validated against this
 * schema before it leaves the data layer.
 */
export const storedRequestSchema = requestSchema.extend({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
});

export type StoredRequest = z.output<typeof storedRequestSchema>;
