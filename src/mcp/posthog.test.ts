import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { posthogServer, stripInternalProperties } from "./posthog";

const PROJECT_ID = "846847";
const PERSONAL_KEY = "phx_test_personal_key";
const HOST = "https://us.posthog.com";

type FetchCall = { url: string; authorization: string | null };

let calls: FetchCall[];
let client: Client;
let fetchMock: ReturnType<typeof vi.fn>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function connect(fetchImpl: typeof fetch) {
  const server = posthogServer({
    fetch: fetchImpl,
    projectId: PROJECT_ID,
    personalApiKey: PERSONAL_KEY,
    host: HOST,
  });
  client = new Client({ name: "test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
}

type Content = { type: string; text: string }[];

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as Content)[0].text;
  return {
    isError: result.isError === true,
    text,
    json: result.isError ? undefined : safeJson(text),
  };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

beforeEach(() => {
  calls = [];
  fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    calls.push({ url, authorization: headers.get("Authorization") });
    return jsonResponse({ results: [] });
  });
});

afterEach(async () => {
  await client?.close();
});

describe("stripInternalProperties", () => {
  it("removes keys that start with $", () => {
    expect(
      stripInternalProperties({
        requestId: "abc",
        team: "operations",
        $browser: "Chrome",
        $current_url: "http://localhost:3000/requests/new",
      }),
    ).toEqual({ requestId: "abc", team: "operations" });
  });
});

describe("get-events", () => {
  it("requests the project events API with filters and strips $ properties", async () => {
    fetchMock.mockImplementation(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        calls.push({ url, authorization: headers.get("Authorization") });
        return jsonResponse({
          results: [
            {
              id: "evt_1",
              event: "request_submitted",
              distinct_id: "visitor-1",
              timestamp: "2026-12-26T13:00:00Z",
              properties: {
                requestId: "req-1",
                team: "operations",
                $browser: "Chrome",
                $ip: "127.0.0.1",
              },
              person: { properties: { email: "hidden@example.com" } },
            },
          ],
        });
      },
    );
    await connect(fetchMock as unknown as typeof fetch);

    const result = await call("get-events", {
      event: "request_submitted",
      visitorId: "visitor-1",
      after: "2026-12-26T12:00:00Z",
      before: "2026-12-26T14:00:00Z",
    });

    expect(result.isError).toBe(false);
    expect(calls).toHaveLength(1);
    expect(calls[0].authorization).toBe(`Bearer ${PERSONAL_KEY}`);

    const requested = new URL(calls[0].url);
    expect(requested.origin + requested.pathname).toBe(
      `${HOST}/api/projects/${PROJECT_ID}/events/`,
    );
    expect(requested.searchParams.get("event")).toBe("request_submitted");
    expect(requested.searchParams.get("distinct_id")).toBe("visitor-1");
    expect(requested.searchParams.get("after")).toBe("2026-12-26T12:00:00Z");
    expect(requested.searchParams.get("before")).toBe("2026-12-26T14:00:00Z");
    expect(requested.searchParams.get("limit")).toBe("100");

    expect(result.json).toEqual({
      count: 1,
      events: [
        {
          id: "evt_1",
          event: "request_submitted",
          distinctId: "visitor-1",
          timestamp: "2026-12-26T13:00:00Z",
          properties: { requestId: "req-1", team: "operations" },
        },
      ],
    });
  });
});

describe("get-event-definitions", () => {
  it("lists event names and last-seen times from the definitions API", async () => {
    fetchMock.mockImplementation(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        calls.push({ url, authorization: headers.get("Authorization") });
        return jsonResponse({
          next: null,
          results: [
            {
              name: "request_form_viewed",
              last_seen_at: "2026-12-26T13:10:00Z",
            },
            {
              name: "request_submitted",
              last_seen_at: "2026-12-26T13:11:00Z",
            },
          ],
        });
      },
    );
    await connect(fetchMock as unknown as typeof fetch);

    const result = await call("get-event-definitions");

    expect(result.isError).toBe(false);
    const requested = new URL(calls[0].url);
    expect(requested.origin + requested.pathname).toBe(
      `${HOST}/api/projects/${PROJECT_ID}/event_definitions/`,
    );
    expect(requested.searchParams.get("limit")).toBe("100");
    expect(calls[0].authorization).toBe(`Bearer ${PERSONAL_KEY}`);
    expect(result.json).toEqual({
      count: 2,
      events: [
        {
          name: "request_form_viewed",
          lastSeenAt: "2026-12-26T13:10:00Z",
        },
        {
          name: "request_submitted",
          lastSeenAt: "2026-12-26T13:11:00Z",
        },
      ],
    });
  });
});

describe("check-event-fired", () => {
  it("returns a confirmation sentence when the event is in the window", async () => {
    fetchMock.mockImplementation(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        calls.push({ url, authorization: headers.get("Authorization") });
        return jsonResponse({
          results: [{ id: "evt_1", event: "request_viewed", properties: {} }],
        });
      },
    );
    await connect(fetchMock as unknown as typeof fetch);

    const before = Date.now();
    const result = await call("check-event-fired", {
      event: "request_viewed",
      minutes: 15,
    });
    const after = Date.now();

    expect(result.isError).toBe(false);
    expect(result.text).toBe("request_viewed fired in the last 15 minutes.");

    const requested = new URL(calls[0].url);
    expect(requested.searchParams.get("event")).toBe("request_viewed");
    expect(requested.searchParams.get("limit")).toBe("1");
    const afterParam = requested.searchParams.get("after");
    expect(afterParam).toBeTruthy();
    const afterMs = Date.parse(afterParam!);
    expect(afterMs).toBeGreaterThanOrEqual(before - 15 * 60_000 - 1000);
    expect(afterMs).toBeLessThanOrEqual(after - 15 * 60_000 + 1000);
  });

  it("returns a negative sentence when no matching event is found", async () => {
    await connect(fetchMock as unknown as typeof fetch);

    const result = await call("check-event-fired", {
      event: "request_status_changed",
      minutes: 5,
    });

    expect(result.isError).toBe(false);
    expect(result.text).toBe(
      "request_status_changed did not fire in the last 5 minutes.",
    );
  });
});
