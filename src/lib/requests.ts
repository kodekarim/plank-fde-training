import { z } from "zod";
import { query, type DbRow } from "./db";
import type { RequestFilters } from "./request-filters";
import {
  requestSchema,
  requestStatusSchema,
  storedRequestSchema,
  type RequestInput,
  type RequestStatus,
  type StoredRequest,
} from "./request-model";

const COLUMNS = "id, title, details, team, priority, status, created_at";

const requestIdSchema = z.uuid();

/**
 * Turns a database row into a validated request. Throws a `ZodError` if the
 * row does not match the request schema, so bad data fails loudly instead of
 * reaching the UI.
 */
function toStoredRequest(row: DbRow): StoredRequest {
  const createdAt = row.created_at;
  return storedRequestSchema.parse({
    ...row,
    createdAt: createdAt instanceof Date ? createdAt.toISOString() : createdAt,
  });
}

/**
 * Validates and stores a new request. Trims strings and applies defaults.
 *
 * Throws a `ZodError` if the input is invalid.
 */
export async function createRequest(
  input: RequestInput,
): Promise<StoredRequest> {
  const parsed = requestSchema.parse(input);
  const { rows } = await query(
    `INSERT INTO requests (title, details, team, priority, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNS}`,
    [parsed.title, parsed.details, parsed.team, parsed.priority, parsed.status],
  );
  const row = rows[0];
  if (!row) {
    throw new Error("INSERT into requests returned no row");
  }
  return toStoredRequest(row);
}

/**
 * Returns requests with the most recently filed first, limited to the given
 * filters. With no filters, returns every request.
 */
export async function listRequests(
  filters: RequestFilters = {},
): Promise<StoredRequest[]> {
  const { rows } = await query(
    `SELECT ${COLUMNS}
     FROM requests
     WHERE ($1::text IS NULL OR team = $1)
       AND ($2::text IS NULL OR status = $2)
     ORDER BY seq DESC`,
    [filters.team ?? null, filters.status ?? null],
  );
  return rows.map(toStoredRequest);
}

/**
 * Returns the request with the given id, or `undefined` if none exists. A
 * value that is not a UUID cannot match any request, so it returns
 * `undefined` without querying.
 */
export async function getRequest(
  id: string,
): Promise<StoredRequest | undefined> {
  if (!requestIdSchema.safeParse(id).success) {
    return undefined;
  }
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM requests WHERE id = $1`,
    [id],
  );
  const row = rows[0];
  return row ? toStoredRequest(row) : undefined;
}

/**
 * Sets the status of a request and returns it, or `undefined` if no request
 * has the given id. The status is validated before it is written.
 */
export async function updateRequest(
  id: string,
  changes: { status: RequestStatus },
): Promise<StoredRequest | undefined> {
  const status = requestStatusSchema.parse(changes.status);
  if (!requestIdSchema.safeParse(id).success) {
    return undefined;
  }
  const { rows } = await query(
    `UPDATE requests SET status = $2 WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, status],
  );
  const row = rows[0];
  return row ? toStoredRequest(row) : undefined;
}
