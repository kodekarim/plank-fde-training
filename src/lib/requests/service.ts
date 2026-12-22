import { getRequestStore, type StoredRequest } from "./store";
import { filterRequests, type RequestFilters } from "./filters";
import { requestSchema, type RequestInput } from "./schema";

/**
 * Validates and stores a new request. Trims strings and applies defaults.
 *
 * Throws a `ZodError` if the input is invalid.
 */
export function createRequest(input: RequestInput): StoredRequest {
  const parsed = requestSchema.parse(input);
  const request: StoredRequest = {
    ...parsed,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  getRequestStore().push(request);
  return request;
}

/** Returns a copy of all stored requests in insertion order. */
export function listRequests(): StoredRequest[] {
  return [...getRequestStore()];
}

/**
 * Returns stored requests with the most recently filed first, limited to the
 * given filters. With no filters, returns every request.
 */
export function listRequestsNewestFirst(
  filters: RequestFilters = {},
): StoredRequest[] {
  return filterRequests(listRequests(), filters).reverse();
}
