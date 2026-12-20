import { z } from "zod";
import {
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  REQUEST_TEAMS,
  requestSchema,
} from "@/lib/requests/schema";

/**
 * Body accepted by `POST /api/requests`. Same fields as the intake form.
 * `status` is server-controlled, so it is not accepted from clients.
 */
export const requestBodySchema = requestSchema.omit({ status: true });
export type RequestBody = z.input<typeof requestBodySchema>;

/** A stored request as returned by the API. */
export const requestResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  details: z.string(),
  team: z.enum(REQUEST_TEAMS),
  priority: z.enum(REQUEST_PRIORITIES),
  status: z.enum(REQUEST_STATUSES),
  createdAt: z.iso.datetime(),
});
export type RequestResponse = z.infer<typeof requestResponseSchema>;

export const listRequestsResponseSchema = z.object({
  requests: z.array(requestResponseSchema),
});
export type ListRequestsResponse = z.infer<typeof listRequestsResponseSchema>;

export const errorResponseSchema = z.object({
  error: z.string(),
  issues: z
    .object({
      formErrors: z.array(z.string()),
      fieldErrors: z.record(z.string(), z.array(z.string())),
    })
    .optional(),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
