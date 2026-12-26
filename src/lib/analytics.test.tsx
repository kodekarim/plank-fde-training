import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initialRequestFormState } from "@/lib/request-form-state";
import { listRequests } from "@/lib/requests";
import { resetRequests } from "@/test/database";
import { submitRequest } from "@/app/requests/new/actions";
import { Track, track } from "./analytics";
import { VISITOR_COOKIE } from "@/lib/visitor-cookie";

const afterCallbacks: Array<() => unknown> = [];

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: (callback: () => unknown) => {
      afterCallbacks.push(callback);
    },
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === VISITOR_COOKIE
        ? { name, value: "22222222-2222-4222-8222-222222222222" }
        : undefined,
  }),
}));

const ORIGINAL_KEY = process.env.POSTHOG_KEY;
const ORIGINAL_HOST = process.env.POSTHOG_HOST;
const fetchMock = vi.fn();

async function flushAfter(): Promise<void> {
  const callbacks = afterCallbacks.splice(0);
  await Promise.all(callbacks.map((callback) => callback()));
}

function formDataFrom(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    formData.set(name, value);
  }
  return formData;
}

beforeEach(async () => {
  afterCallbacks.length = 0;
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);
  process.env.POSTHOG_KEY = "phc_test_key";
  await resetRequests();
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (ORIGINAL_KEY === undefined) delete process.env.POSTHOG_KEY;
  else process.env.POSTHOG_KEY = ORIGINAL_KEY;
  if (ORIGINAL_HOST === undefined) delete process.env.POSTHOG_HOST;
  else process.env.POSTHOG_HOST = ORIGINAL_HOST;
});

describe("track", () => {
  it("does nothing when POSTHOG_KEY is not configured", async () => {
    delete process.env.POSTHOG_KEY;

    await track("request_form_viewed");
    await flushAfter();

    expect(afterCallbacks).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts to the PostHog capture endpoint after the response", async () => {
    await track("request_submitted", {
      requestId: "33333333-3333-4333-8333-333333333333",
      team: "operations",
    });

    expect(fetchMock).not.toHaveBeenCalled();
    await flushAfter();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://us.i.posthog.com/capture/");
    expect(init.method).toBe("POST");

    const body = JSON.parse(String(init.body)) as {
      api_key: string;
      event: string;
      distinct_id: string;
      properties: Record<string, unknown>;
    };
    expect(body.api_key).toBe("phc_test_key");
    expect(body.event).toBe("request_submitted");
    expect(body.distinct_id).toBe("22222222-2222-4222-8222-222222222222");
    expect(body.properties.requestId).toBe(
      "33333333-3333-4333-8333-333333333333",
    );
    expect(body.properties.team).toBe("operations");
    expect(body.properties.title).toBeUndefined();
    expect(body.properties.details).toBeUndefined();
  });

  it("captures on the ingestion host even when POSTHOG_HOST is the API host", async () => {
    process.env.POSTHOG_HOST = "https://us.posthog.com";

    await track("request_form_viewed");
    await flushAfter();

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://us.i.posthog.com/capture/");
  });

  it("drops personal or unknown properties", async () => {
    await track("request_submitted", {
      requestId: "33333333-3333-4333-8333-333333333333",
      team: "finance",
      title: "Need a new laptop",
      email: "person@example.com",
    } as never);
    await flushAfter();

    const body = JSON.parse(
      String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body),
    ) as { properties: Record<string, unknown> };
    expect(body.properties).toMatchObject({
      requestId: "33333333-3333-4333-8333-333333333333",
      team: "finance",
    });
    expect(body.properties.title).toBeUndefined();
    expect(body.properties.email).toBeUndefined();
  });

  it("swallows capture failures", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    await expect(track("request_viewed")).resolves.toBeUndefined();
    await expect(flushAfter()).resolves.toBeUndefined();
  });
});

describe("Track", () => {
  it("records the form page view inside a Suspense boundary", () => {
    const element = Track();

    expect(element.type).toBe(Suspense);
  });
});

describe("analytics failures", () => {
  it("does not break request submission when capture fails", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    await expect(
      submitRequest(
        initialRequestFormState,
        formDataFrom({
          title: "Laptop replacement",
          details: "Fan is failing",
          team: "operations",
          priority: "high",
        }),
      ),
    ).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });

    expect(await listRequests()).toHaveLength(1);
    await flushAfter();
  });
});
