import { query } from "@/lib/db";

/**
 * Empties the requests table so each test starts with no requests. Call from
 * `beforeEach`. Requires the in-memory database (`DATABASE_URL=memory://`),
 * which vitest.config.mts sets for every test.
 */
export async function resetRequests(): Promise<void> {
  await query("TRUNCATE requests RESTART IDENTITY");
}
