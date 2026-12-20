import { z } from "zod";

export const REQUEST_TEAMS = ["operations", "finance", "support"] as const;
export const REQUEST_PRIORITIES = ["low", "medium", "high"] as const;
/**
 * Placeholder lifecycle values. No workflow sets these yet; every request is
 * `open` until a later ticket defines real status transitions.
 */
export const REQUEST_STATUSES = ["open", "in_progress", "done"] as const;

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
  status: z.enum(REQUEST_STATUSES).default("open"),
});

/** Input shape accepted by `createRequest`; `priority` may be omitted. */
export type RequestInput = z.input<typeof requestSchema>;

/** Validated request with defaults applied. */
export type Request = z.output<typeof requestSchema>;
