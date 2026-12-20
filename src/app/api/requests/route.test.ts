import { beforeEach, describe, expect, it, vi } from "vitest";
// `connection()` only works inside a real request. Unit tests call the
// handlers directly, so it is stubbed; the built server is checked separately.
vi.mock("next/server", () => ({ connection: async () => {} }));

import { GET, POST } from "./route";
import {
  errorResponseSchema,
  listRequestsResponseSchema,
  requestResponseSchema,
} from "./types";

const URL = "http://localhost/api/requests";

function postJson(body: unknown): Request {
  return new Request(URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const valid = {
  title: "  Laptop replacement  ",
  details: " My laptop fan is failing. ",
  team: "operations",
  priority: "high",
};

beforeEach(() => {
  globalThis.__workbotRequests = [];
});

describe("GET /api/requests", () => {
  it("returns an empty list when nothing has been filed", async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const body = listRequestsResponseSchema.parse(await response.json());
    expect(body.requests).toEqual([]);
  });

  it("returns requests newest first", async () => {
    await POST(postJson({ ...valid, title: "First" }));
    await POST(postJson({ ...valid, title: "Second" }));

    const body = listRequestsResponseSchema.parse(
      await (await GET()).json(),
    );
    expect(body.requests.map((r) => r.title)).toEqual(["Second", "First"]);
  });
});

describe("POST /api/requests", () => {
  it("creates a trimmed request and returns it with 201", async () => {
    const response = await POST(postJson(valid));
    expect(response.status).toBe(201);

    const created = requestResponseSchema.parse(await response.json());
    expect(created.title).toBe("Laptop replacement");
    expect(created.details).toBe("My laptop fan is failing.");
    expect(created.team).toBe("operations");
    expect(created.priority).toBe("high");
    expect(created.status).toBe("open");
    expect(created.id).toEqual(expect.any(String));
  });

  it("applies the default priority when omitted", async () => {
    const response = await POST(
      postJson({ title: "Printer", details: "Jammed", team: "support" }),
    );
    const created = requestResponseSchema.parse(await response.json());

    expect(created.priority).toBe("low");
  });

  it("makes the created request visible to GET", async () => {
    await POST(postJson(valid));

    const body = listRequestsResponseSchema.parse(
      await (await GET()).json(),
    );
    expect(body.requests).toHaveLength(1);
    expect(body.requests[0].title).toBe("Laptop replacement");
  });

  it("ignores a client-supplied status and stores open", async () => {
    const response = await POST(postJson({ ...valid, status: "done" }));
    expect(response.status).toBe(201);

    const created = requestResponseSchema.parse(await response.json());
    expect(created.status).toBe("open");
  });

  it("returns 400 with field errors for invalid fields", async () => {
    const response = await POST(
      postJson({ title: "   ", details: "", team: "legal" }),
    );
    expect(response.status).toBe(400);

    const body = errorResponseSchema.parse(await response.json());
    expect(body.error).toBe("Invalid request");
    expect(body.issues?.fieldErrors.title).toEqual(["Title is required"]);
    expect(body.issues?.fieldErrors.details).toEqual([
      "Details are required",
    ]);
    expect(body.issues?.fieldErrors.team).toEqual(["Choose a team"]);
  });

  it("returns 400 when the body is not a JSON object", async () => {
    const response = await POST(postJson(null));
    expect(response.status).toBe(400);

    const body = errorResponseSchema.parse(await response.json());
    expect(body.issues?.formErrors.length).toBeGreaterThan(0);
  });

  it("returns 400 when the body is not valid JSON", async () => {
    const response = await POST(
      new Request(URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not json",
      }),
    );
    expect(response.status).toBe(400);

    const body = errorResponseSchema.parse(await response.json());
    expect(body.error).toBe("Request body must be valid JSON");
  });

  it("stores nothing when the request is invalid", async () => {
    await POST(postJson({ title: "" }));

    const body = listRequestsResponseSchema.parse(
      await (await GET()).json(),
    );
    expect(body.requests).toEqual([]);
  });
});
