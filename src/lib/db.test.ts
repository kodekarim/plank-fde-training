import { afterEach, describe, expect, it, vi } from "vitest";
import { closeDatabase, getDatabaseUrl, query } from "./db";
import { schemaStatements } from "./schema";

afterEach(async () => {
  vi.unstubAllEnvs();
  await closeDatabase();
});

describe("getDatabaseUrl", () => {
  it("returns the trimmed URL when set", () => {
    expect(getDatabaseUrl("  memory://  ")).toBe("memory://");
  });

  it("returns undefined when unset or blank", () => {
    expect(getDatabaseUrl("")).toBeUndefined();
    expect(getDatabaseUrl("   ")).toBeUndefined();
  });
});

describe("query", () => {
  it("runs parameterized SQL and returns rows", async () => {
    const { rows } = await query<{ n: number; label: string }>(
      "SELECT $1::int AS n, $2::text AS label",
      [7, "ok"],
    );

    expect(rows).toEqual([{ n: 7, label: "ok" }]);
  });

  it("can run SELECT 1, which the health check uses", async () => {
    const { rows } = await query("SELECT 1 AS one");

    expect(rows).toHaveLength(1);
  });
});

describe("schema", () => {
  it("applies every statement again without error", async () => {
    await query("SELECT 1");

    for (const statement of schemaStatements) {
      await expect(query(statement)).resolves.toBeDefined();
    }
  });

  it("creates the requests table on first use", async () => {
    const { rows } = await query<{ exists: boolean }>(
      "SELECT to_regclass('requests') IS NOT NULL AS exists",
    );

    expect(rows[0].exists).toBe(true);
  });
});

describe("closeDatabase", () => {
  it("discards memory:// data, so the next query starts empty", async () => {
    await query(
      "INSERT INTO requests (title, details, team, priority, status) VALUES ('a', 'b', 'support', 'low', 'open')",
    );
    await closeDatabase();

    const { rows } = await query<{ count: number }>(
      "SELECT count(*)::int AS count FROM requests",
    );
    expect(rows[0].count).toBe(0);
  });
});

describe("unsupported DATABASE_URL", () => {
  it("rejects without echoing the URL, which may contain a password", async () => {
    vi.stubEnv("DATABASE_URL", "mysql://app:hunter2@db.example.com/workbot");
    await closeDatabase();

    const error = await query("SELECT 1").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toContain("hunter2");
  });
});
