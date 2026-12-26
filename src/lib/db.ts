import { mkdirSync } from "node:fs";
import { schemaStatements } from "./schema";

/**
 * Database access. One query function, three drivers, chosen by DATABASE_URL:
 *
 * - `postgres://` or `postgresql://`: a PostgreSQL server via postgres.js.
 * - `memory://`: an in-memory PGlite database, for tests.
 * - unset: a PGlite database stored on disk. On Vercel the project directory is
 *   read-only, so it falls back to `/tmp`, which lasts only as long as the
 *   instance does.
 *
 * Schema statements run once per connection, before the first query.
 */

export type QueryParam = string | number | boolean | null | Date;

export type DbRow = Record<string, unknown>;

export interface QueryResult<T> {
  rows: T[];
}

interface Driver {
  rows(text: string, params: QueryParam[]): Promise<DbRow[]>;
  close(): Promise<void>;
}

const LOCAL_PGLITE_DIR = ".data/pglite";
const VERCEL_PGLITE_DIR = "/tmp/workbot-pglite";
const CONNECT_TIMEOUT_SECONDS = 5;

declare global {
  var __workbotDb: Promise<Driver> | undefined;
}

/** Returns the configured DATABASE_URL, or `undefined` when it is unset or blank. */
export function getDatabaseUrl(
  value: string | undefined = process.env.DATABASE_URL,
): string | undefined {
  const url = value?.trim();
  return url ? url : undefined;
}

async function openPglite(dataDir: string): Promise<Driver> {
  // Loaded on demand so deployments that use postgres.js never pay for it.
  const { PGlite } = await import("@electric-sql/pglite");
  if (!dataDir.startsWith("memory://")) {
    // PGlite does not create parent directories itself.
    mkdirSync(dataDir, { recursive: true });
  }
  const db = new PGlite(dataDir);
  return {
    rows: async (text, params) => (await db.query<DbRow>(text, params)).rows,
    close: () => db.close(),
  };
}

async function openPostgres(url: string): Promise<Driver> {
  const postgres = (await import("postgres")).default;
  const sql = postgres(url, {
    max: 5,
    connect_timeout: CONNECT_TIMEOUT_SECONDS,
    // Silences "relation already exists, skipping" notices from the idempotent schema.
    onnotice: () => {},
  });
  return {
    rows: async (text, params) => [
      ...(await sql.unsafe<DbRow[]>(text, params)),
    ],
    close: () => sql.end(),
  };
}

async function openDriver(): Promise<Driver> {
  const url = getDatabaseUrl();
  if (url === undefined) {
    return openPglite(
      process.env.VERCEL ? VERCEL_PGLITE_DIR : LOCAL_PGLITE_DIR,
    );
  }
  if (url === "memory://") {
    return openPglite("memory://");
  }
  if (/^postgres(ql)?:\/\//.test(url)) {
    return openPostgres(url);
  }
  // Do not echo the URL: it may contain a password.
  throw new Error(
    "DATABASE_URL must be postgres://, postgresql://, or memory://",
  );
}

async function openDatabase(): Promise<Driver> {
  const driver = await openDriver();
  try {
    for (const statement of schemaStatements) {
      await driver.rows(statement, []);
    }
    return driver;
  } catch (error) {
    await driver.close().catch(() => {});
    throw error;
  }
}

function database(): Promise<Driver> {
  globalThis.__workbotDb ??= openDatabase().catch((error: unknown) => {
    // Forget the failed attempt so the next query retries instead of
    // reusing a rejected promise.
    globalThis.__workbotDb = undefined;
    throw error;
  });
  return globalThis.__workbotDb;
}

/**
 * Runs a parameterized SQL statement and returns its rows. Parameters are
 * passed positionally as `$1`, `$2`, and so on; never interpolate values into
 * `text`.
 *
 * Throws if the database is unreachable or the statement fails.
 */
export async function query<T = DbRow>(
  text: string,
  params: QueryParam[] = [],
): Promise<QueryResult<T>> {
  const driver = await database();
  return { rows: (await driver.rows(text, params)) as T[] };
}

/**
 * Closes the shared connection. The next query opens a fresh one, which for
 * `memory://` means an empty database. Intended for tests and shutdown.
 */
export async function closeDatabase(): Promise<void> {
  const pending = globalThis.__workbotDb;
  globalThis.__workbotDb = undefined;
  if (pending) {
    const driver = await pending.catch(() => undefined);
    await driver?.close();
  }
}
