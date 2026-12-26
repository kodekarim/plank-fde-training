import { afterEach, describe, expect, it, vi } from "vitest";
// `connection()` only works inside a real request. Unit tests call the
// handler directly, so it is stubbed.
vi.mock("next/server", () => ({ connection: async () => {} }));

import { closeDatabase } from "@/lib/db";
import { GET } from "./route";
import { healthResponseSchema } from "./types";

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await closeDatabase();
});

describe("GET /api/health", () => {
  it("returns 200 with database ok when SELECT 1 succeeds", async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const body = healthResponseSchema.parse(await response.json());
    expect(body.status).toBe("ok");
    expect(body.database).toBe("ok");
  });

  it("returns 503 when the database cannot be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Port 1 has no listener, so the connection is refused.
    vi.stubEnv("DATABASE_URL", "postgres://app:secret@127.0.0.1:1/workbot");
    await closeDatabase();

    const response = await GET();
    expect(response.status).toBe(503);

    const body = healthResponseSchema.parse(await response.json());
    expect(body.status).toBe("unavailable");
    expect(body.database).toBe("unavailable");
  });
});
