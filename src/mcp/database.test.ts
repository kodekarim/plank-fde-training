import { PGlite } from "@electric-sql/pglite";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  assertReadOnlySql,
  createPgliteReadOnlyQuery,
  createPostgresReadOnlyQuery,
  databaseServer,
  MAX_QUERY_ROWS,
} from "./database";

let db: PGlite;
let client: Client;
let readOnly: (text: string) => Promise<{ rows: Record<string, unknown>[] }>;

beforeAll(async () => {
  db = new PGlite();
  // Seed while the connection is still writable.
  await db.exec(`
    CREATE TABLE customers (
      id integer PRIMARY KEY,
      name text NOT NULL
    );
    CREATE TABLE orders (
      id integer PRIMARY KEY,
      customer_id integer NOT NULL REFERENCES customers(id),
      total integer NOT NULL CHECK (total >= 0)
    );
    INSERT INTO customers VALUES (1, 'Ada'), (2, 'Grace'), (3, 'Linus');
    INSERT INTO orders SELECT g, 1 + (g % 3), g FROM generate_series(1, 150) AS g;
  `);

  // From here on the server only gets a read-only connection.
  readOnly = await createPgliteReadOnlyQuery(db);
  const server = databaseServer(readOnly);
  client = new Client({ name: "test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
});

afterAll(async () => {
  await client.close();
  await db.close();
});

type Content = { type: string; text: string }[];

/** Calls a tool and returns its text, error flag, and parsed JSON when it succeeded. */
async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as Content)[0].text;
  return {
    isError: result.isError === true,
    text,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tool output shape varies per tool
    json: result.isError ? undefined : (JSON.parse(text) as any),
  };
}

describe("query tool", () => {
  it("runs a SELECT and returns the rows", async () => {
    const result = await call("query", {
      sql: "SELECT id, name FROM customers ORDER BY id",
    });

    expect(result.isError).toBe(false);
    expect(result.json.rowCount).toBe(3);
    expect(result.json.truncated).toBe(false);
    expect(result.json.rows[0]).toEqual({ id: 1, name: "Ada" });
  });

  it("returns at most 100 rows and reports truncation", async () => {
    const result = await call("query", {
      sql: "SELECT g FROM generate_series(1, 150) AS g",
    });

    expect(result.isError).toBe(false);
    expect(result.json.rows).toHaveLength(MAX_QUERY_ROWS);
    expect(result.json.rowCount).toBe(MAX_QUERY_ROWS);
    expect(result.json.truncated).toBe(true);
  });

  it("serializes bigint results such as count(*)", async () => {
    const result = await call("query", {
      sql: "SELECT count(*) AS n FROM orders",
    });

    expect(result.isError).toBe(false);
    expect(String(result.json.rows[0].n)).toBe("150");
  });

  it("accepts a WITH query and a trailing semicolon", async () => {
    const result = await call("query", {
      sql: "WITH big AS (SELECT * FROM orders WHERE total > 148) SELECT id FROM big;",
    });

    expect(result.isError).toBe(false);
    expect(result.json.rowCount).toBe(2);
  });

  it("rejects a write statement before it reaches the database", async () => {
    const result = await call("query", {
      sql: "INSERT INTO customers VALUES (9, 'Mallory')",
    });

    expect(result.isError).toBe(true);
    expect(result.text).toContain("SELECT, WITH or VALUES");
    const check = await call("query", {
      sql: "SELECT count(*) AS n FROM customers",
    });
    expect(String(check.json.rows[0].n)).toBe("3");
  });

  it("rejects more than one statement", async () => {
    const result = await call("query", {
      sql: "SELECT 1; DELETE FROM customers",
    });

    expect(result.isError).toBe(true);
    expect(result.text).toContain("Only one SQL statement");
  });

  it("blocks a data-modifying CTE at the database level", async () => {
    await expect(
      readOnly(
        "WITH gone AS (DELETE FROM customers RETURNING id) SELECT * FROM gone",
      ),
    ).rejects.toThrow(/read-only/);
  });

  it("returns a tool error for a data-modifying CTE", async () => {
    const result = await call("query", {
      sql: "WITH gone AS (DELETE FROM customers RETURNING id) SELECT * FROM gone",
    });

    expect(result.isError).toBe(true);
  });

  it("cannot be unlocked by changing default_transaction_read_only", async () => {
    const unlock = await call("query", {
      sql: "SELECT set_config('default_transaction_read_only', 'off', false)",
    });
    expect(unlock.isError).toBe(false);

    await expect(
      readOnly(
        "WITH gone AS (DELETE FROM customers RETURNING id) SELECT * FROM gone",
      ),
    ).rejects.toThrow(/read-only/);

    const check = await call("query", {
      sql: "SELECT count(*) AS n FROM customers",
    });
    expect(String(check.json.rows[0].n)).toBe("3");
  });

  it("returns a readable error for invalid SQL", async () => {
    const result = await call("query", { sql: "SELECT * FROM no_such_table" });

    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/no_such_table/);
  });

  it("rejects empty SQL", async () => {
    const result = await call("query", { sql: "   ;  " });

    expect(result.isError).toBe(true);
    expect(result.text).toContain("SQL is empty");
  });
});

describe("schema tool", () => {
  it("lists tables, columns, constraints and relationships", async () => {
    const result = await call("schema");

    expect(result.isError).toBe(false);
    const names = result.json.tables.map((t: { name: string }) => t.name);
    expect(names).toEqual(["customers", "orders"]);

    const orders = result.json.tables.find(
      (t: { name: string }) => t.name === "orders",
    );
    expect(orders.columns).toContainEqual({
      name: "customer_id",
      type: "integer",
      nullable: false,
      default: null,
    });
    const kinds = orders.constraints.map((c: { type: string }) => c.type);
    expect(kinds).toEqual(
      expect.arrayContaining(["PRIMARY KEY", "FOREIGN KEY", "CHECK"]),
    );

    expect(result.json.relationships).toEqual([
      {
        name: "orders_customer_id_fkey",
        from: "orders",
        to: "customers",
        definition: "FOREIGN KEY (customer_id) REFERENCES customers(id)",
      },
    ]);
  });
});

describe("describe-table tool", () => {
  it("returns columns, row count and five sample rows", async () => {
    const result = await call("describe-table", { table: "orders" });

    expect(result.isError).toBe(false);
    expect(result.json.table).toBe("orders");
    expect(
      result.json.columns.map((c: { column_name: string }) => c.column_name),
    ).toEqual(["id", "customer_id", "total"]);
    expect(result.json.rowCount).toBe(150);
    expect(result.json.sampleRows).toHaveLength(5);
  });

  it("rejects a table that does not exist", async () => {
    const result = await call("describe-table", { table: "missing" });

    expect(result.isError).toBe(true);
    expect(result.text).toContain('Unknown table "missing"');
  });

  it("rejects a name that is not an identifier, without running SQL", async () => {
    const result = await call("describe-table", {
      table: "orders; DROP TABLE orders",
    });

    expect(result.isError).toBe(true);
    expect(result.text).toContain("not a valid table name");
    const still = await call("describe-table", { table: "orders" });
    expect(still.isError).toBe(false);
  });

  it("rejects system catalog tables that are not public tables", async () => {
    const result = await call("describe-table", { table: "pg_class" });

    expect(result.isError).toBe(true);
    expect(result.text).toContain("Unknown table");
  });
});

describe("db://tables resource", () => {
  it("lists the public tables", async () => {
    const result = await client.readResource({ uri: "db://tables" });
    const content = result.contents[0] as { text: string };
    const { tables } = JSON.parse(content.text) as { tables: string[] };

    expect(tables).toEqual(["customers", "orders"]);
  });
});

describe("assertReadOnlySql", () => {
  it("accepts SELECT, WITH and VALUES and strips trailing semicolons", () => {
    expect(assertReadOnlySql("  select 1;; ")).toBe("select 1");
    expect(assertReadOnlySql("WITH a AS (SELECT 1) SELECT * FROM a")).toMatch(
      /^WITH/,
    );
    expect(assertReadOnlySql("VALUES (1)")).toBe("VALUES (1)");
  });

  it("rejects writes, DDL and multiple statements", () => {
    expect(() => assertReadOnlySql("DELETE FROM customers")).toThrow(
      /SELECT, WITH or VALUES/,
    );
    expect(() =>
      assertReadOnlySql("SET default_transaction_read_only = off"),
    ).toThrow();
    expect(() => assertReadOnlySql("SELECT 1; SELECT 2")).toThrow(
      /Only one SQL statement/,
    );
  });
});

// Runs only when a real PostgreSQL server is given, for example:
//   MCP_TEST_DATABASE_URL=postgres://user@127.0.0.1:5432/db pnpm test
describe.skipIf(!process.env.MCP_TEST_DATABASE_URL)(
  "postgres read-only connection",
  () => {
    it("starts sessions read-only and rejects DDL", async () => {
      const query = createPostgresReadOnlyQuery(
        process.env.MCP_TEST_DATABASE_URL!,
      );
      try {
        const shown = await query("SHOW default_transaction_read_only");
        expect(shown.rows[0].default_transaction_read_only).toBe("on");

        await expect(
          query("CREATE TABLE mcp_should_not_exist (id integer)"),
        ).rejects.toThrow(/read-only/);
      } finally {
        await query.close();
      }
    });
  },
);
