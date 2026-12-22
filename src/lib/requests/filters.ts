import { z } from "zod";
import { REQUEST_STATUSES, REQUEST_TEAMS } from "./schema";
import type { StoredRequest } from "./store";

/**
 * Filters for the requests list, read from the URL query string.
 *
 * Each value is caught on its own, so an unknown team, an unknown status, or a
 * repeated parameter (`?team=a&team=b`) is dropped and the list stays
 * unfiltered for that field instead of failing.
 */
export const requestFiltersSchema = z.object({
  team: z.enum(REQUEST_TEAMS).optional().catch(undefined),
  status: z.enum(REQUEST_STATUSES).optional().catch(undefined),
});

export type RequestFilters = z.output<typeof requestFiltersSchema>;

/** Shape of Next.js `searchParams` for a page. */
export type SearchParams = Record<string, string | string[] | undefined>;

/** Parses raw query parameters into filters. Never throws. */
export function parseRequestFilters(
  searchParams: SearchParams,
): RequestFilters {
  const result = requestFiltersSchema.safeParse(searchParams);
  return result.success ? result.data : {};
}

/** Returns the requests that match every filter that is set. */
export function filterRequests(
  requests: StoredRequest[],
  filters: RequestFilters,
): StoredRequest[] {
  return requests.filter(
    (request) =>
      (filters.team === undefined || request.team === filters.team) &&
      (filters.status === undefined || request.status === filters.status),
  );
}

/** True when at least one filter is set. */
export function hasRequestFilters(filters: RequestFilters): boolean {
  return filters.team !== undefined || filters.status !== undefined;
}
