import { getRequestStore, type StoredRequest } from "./store";
import { filterRequests, type RequestFilters } from "./filters";
import { requestSchema, type Request, type RequestInput } from "./schema";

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

/** Returns the stored request with the given id, or `undefined` if none exists. */
export function getRequest(id: string): StoredRequest | undefined {
  return getRequestStore().find((request) => request.id === id);
}

/**
 * Sets the status of a stored request and returns it, or `undefined` if no
 * request has the given id. The status must already be validated.
 */
export function updateRequestStatus(
  id: string,
  status: Request["status"],
): StoredRequest | undefined {
  const request = getRequest(id);
  if (request) {
    request.status = status;
  }
  return request;
}
