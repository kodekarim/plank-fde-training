import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { z } from "zod";
import type { QueryParam } from "@/lib/db";

/** Maximum rows the `query` tool returns. */
export const MAX_QUERY_ROWS = 100;
/** Rows returned by `describe-table`. */
const SAMPLE_ROWS = 5;
const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;
const CONSTRAINT_KINDS: Record<string, string> = {
  p: "PRIMARY KEY",
  f: "FOREIGN KEY",
  u: "UNIQUE",
  c: "CHECK",
  x: "EXCLUDE",
};

type Row = Record<string, unknown>;

/**
 * Runs one parameterized statement and returns its rows. The server relies on
 * this being a read-only connection; see `createPostgresReadOnlyQuery` and
 * `createPgliteReadOnlyQuery`. Do not pass a writable query here.
 */
export type QueryFn = (
  text: string,
  params?: QueryParam[],
) => Promise<{ rows: Row[] }>;

/**
 * Checks that the SQL is one read-only statement and returns it without a
 * trailing semicolon. This is an early, readable check only. The database's
 * read-only transaction is what actually blocks writes.
 *
 * Throws if the SQL is empty, contains more than one statement (any
 * semicolon, including one inside a string literal), or does not start with
 * SELECT, WITH or VALUES.
 */
export function assertReadOnlySql(input: string): string {
  const sql = input
    .trim()
    .replace(/;+\s*$/, "")
    .trim();
  if (sql === "") {
    throw new Error("SQL is empty.");
  }
  if (sql.includes(";")) {
    throw new Error("Only one SQL statement is allowed.");
  }
  if (!/^(select|with|values)\b/i.test(sql)) {
    throw new Error(
      "Only read-only statements are allowed. The SQL must start with SELECT, WITH or VALUES.",
    );
  }
  return sql;
}

/** Quotes an identifier for SQL. Only call this on names already checked against the database. */
export function quoteIdentifier(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

/**
 * Opens a postgres.js connection whose sessions default to read-only, and
 * returns a query function that runs every statement in a `BEGIN READ ONLY`
 * transaction. The read-only default is a connection startup parameter, so a
 * session cannot switch it off with `SET`; the explicit transaction also
 * cannot be undone from inside a statement.
 */
export function createPostgresReadOnlyQuery(
  url: string,
): QueryFn & { close(): Promise<void> } {
  const sql = postgres(url, {
    max: 2,
    connect_timeout: 5,
    onnotice: () => {},
    connection: {
      default_transaction_read_only: true,
      statement_timeout: 5000,
      application_name: "workbot-mcp",
    },
  });
  const query: QueryFn = async (text, params = []) => {
    const rows = await sql.begin("read only", async (tx) => [
      ...(await tx.unsafe<Row[]>(text, params)),
    ]);
    return { rows };
  };
  return Object.assign(query, { close: () => sql.end() });
}

/**
 * Wraps an in-process PGlite database as a read-only query function. Sets
 * `default_transaction_read_only` for the session and runs each statement in
 * a `BEGIN READ ONLY` transaction, one at a time, since PGlite has one
 * connection.
 */
export async function createPgliteReadOnlyQuery(db: PGlite): Promise<QueryFn> {
  await db.exec("SET default_transaction_read_only = on");
  let queue: Promise<unknown> = Promise.resolve();
  return (text, params = []) => {
    const run = queue.then(async () => {
      await db.exec("BEGIN READ ONLY");
      try {
        const result = await db.query<Row>(text, params);
        return { rows: result.rows };
      } finally {
        await db.exec("ROLLBACK");
      }
    });
    queue = run.catch(() => undefined);
    return run;
  };
}

async function listTableNames(query: QueryFn): Promise<string[]> {
  const { rows } = await query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`,
  );
  return rows.map((row) => String(row.table_name));
}

function assertTableName(name: string, tables: string[]): void {
  if (!IDENTIFIER_PATTERN.test(name)) {
    throw new Error(`"${name}" is not a valid table name.`);
  }
  if (!tables.includes(name)) {
    throw new Error(
      `Unknown table "${name}". Read the db://tables resource to list the tables.`,
    );
  }
}

async function readSchema(query: QueryFn) {
  const tables = await listTableNames(query);
  const { rows: columns } = await query(
    `SELECT table_name, column_name, data_type, is_nullable, column_default
     FROM information_schema.columns
     WHERE table_schema = 'public'
     ORDER BY table_name, ordinal_position`,
  );
  const { rows: constraints } = await query(
    `SELECT cl.relname AS table_name,
            c.conname AS name,
            c.contype AS kind,
            pg_get_constraintdef(c.oid) AS definition,
            rc.relname AS referenced_table
     FROM pg_constraint c
     JOIN pg_class cl ON cl.oid = c.conrelid
     JOIN pg_namespace n ON n.oid = cl.relnamespace
     LEFT JOIN pg_class rc ON rc.oid = c.confrelid
     WHERE n.nspname = 'public'
     ORDER BY cl.relname, c.conname`,
  );

  const known = new Set(tables);
  const ownConstraints = constraints.filter((c) =>
    known.has(String(c.table_name)),
  );
  return {
    tables: tables.map((table) => ({
      name: table,
      columns: columns
        .filter((c) => c.table_name === table)
        .map((c) => ({
          name: String(c.column_name),
          type: String(c.data_type),
          nullable: c.is_nullable === "YES",
          default: c.column_default === null ? null : String(c.column_default),
        })),
      constraints: ownConstraints
        .filter((c) => c.table_name === table)
        .map((c) => ({
          name: String(c.name),
          type: CONSTRAINT_KINDS[String(c.kind)] ?? String(c.kind),
          definition: String(c.definition),
        })),
    })),
    relationships: ownConstraints
      .filter((c) => c.kind === "f")
      .map((c) => ({
        name: String(c.name),
        from: String(c.table_name),
        to: String(c.referenced_table),
        definition: String(c.definition),
      })),
  };
}

// JSON cannot hold bigint values (for example from count(*)), so send them as strings.
function jsonReplacer(_key: string, value: unknown): unknown {
  return typeof value === "bigint" ? value.toString() : value;
}

function jsonResult(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(value, jsonReplacer, 2),
      },
    ],
  };
}

/** A tool error: `isError` is set and the message is readable by the caller. */
function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

async function runTool(action: () => Promise<unknown>) {
  try {
    return jsonResult(await action());
  } catch (error) {
    return errorResult(error);
  }
}

/**
 * Builds the database MCP server. Tools: `query`, `schema`, `describe-table`.
 * Resource: `db://tables`. Every database call goes through `query`, so the
 * server is only as read-only as the function it is given.
 */
export function databaseServer(query: QueryFn): McpServer {
  const server = new McpServer({ name: "workbot-database", version: "1.0.0" });

  server.registerTool(
    "query",
    {
      title: "Run read-only SQL",
      description: `Run one read-only SQL statement (SELECT, WITH or VALUES). Returns at most ${MAX_QUERY_ROWS} rows; "truncated" is true when more rows matched.`,
      inputSchema: { sql: z.string().min(1).max(10_000) },
    },
    ({ sql }) =>
      runTool(async () => {
        const statement = assertReadOnlySql(sql);
        // Wrapping the statement lets the row limit apply to any query shape.
        const { rows } = await query(
          `SELECT * FROM (\n${statement}\n) AS limited_query LIMIT ${MAX_QUERY_ROWS + 1}`,
        );
        return {
          rowCount: Math.min(rows.length, MAX_QUERY_ROWS),
          truncated: rows.length > MAX_QUERY_ROWS,
          rows: rows.slice(0, MAX_QUERY_ROWS),
        };
      }),
  );

  server.registerTool(
    "schema",
    {
      title: "Describe the schema",
      description:
        "List the public tables with their columns, types, nullability, defaults and constraints, and the foreign-key relationships between them.",
    },
    () => runTool(() => readSchema(query)),
  );

  server.registerTool(
    "describe-table",
    {
      title: "Describe a table",
      description: `Describe one public table: columns, total row count, and the first ${SAMPLE_ROWS} rows. The name must match a table listed by db://tables.`,
      inputSchema: { table: z.string().min(1).max(200) },
    },
    ({ table }) =>
      runTool(async () => {
        assertTableName(table, await listTableNames(query));
        const target = quoteIdentifier(table);
        const { rows: columns } = await query(
          `SELECT column_name, data_type, is_nullable, column_default
           FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = $1
           ORDER BY ordinal_position`,
          [table],
        );
        const { rows: counted } = await query(
          `SELECT count(*)::int AS row_count FROM ${target}`,
        );
        const { rows: sample } = await query(
          `SELECT * FROM ${target} LIMIT ${SAMPLE_ROWS}`,
        );
        return {
          table,
          columns,
          rowCount: counted[0].row_count,
          sampleRows: sample,
        };
      }),
  );

  server.registerResource(
    "tables",
    "db://tables",
    {
      title: "Database tables",
      description: "Names of the public tables in the database.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            { tables: await listTableNames(query) },
            null,
            2,
          ),
        },
      ],
    }),
  );

  return server;
}
