import { z } from "zod";

/** Body of `GET /api/health`. `status` and `database` are `unavailable` when the database check fails, and the response is HTTP 503. */
export const healthResponseSchema = z.object({
  app: z.string(),
  environment: z.enum(["development", "preview", "production"]),
  commit: z.string(),
  status: z.enum(["ok", "unavailable"]),
  database: z.enum(["ok", "unavailable"]),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
