import { afterEach, beforeEach, describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, proxy } from "./proxy";
import { VISITOR_COOKIE } from "@/lib/visitor-cookie";

const ORIGINAL = process.env.ADMIN_PASSWORD;

function request(
  path: string,
  options?: { authorization?: string; cookie?: string },
): NextRequest {
  const headers = new Headers();
  if (options?.authorization)
    headers.set("authorization", options.authorization);
  if (options?.cookie) headers.set("cookie", options.cookie);
  return new NextRequest(`http://localhost${path}`, { headers });
}

const basic = (user: string, pass: string) =>
  "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");

function visitorCookie(response: Response): string | undefined {
  return response.headers.get("set-cookie") ?? undefined;
}

beforeEach(() => {
  process.env.ADMIN_PASSWORD = "s3cret";
});

afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = ORIGINAL;
});

describe("proxy matcher", () => {
  it("runs on app pages and skips api, Next internals, and the favicon", () => {
    expect(unstable_doesMiddlewareMatch({ config, url: "/requests/new" })).toBe(
      true,
    );
    expect(unstable_doesMiddlewareMatch({ config, url: "/admin" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/api/health" })).toBe(
      false,
    );
    expect(
      unstable_doesMiddlewareMatch({ config, url: "/_next/static/chunk.js" }),
    ).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, url: "/favicon.ico" })).toBe(
      false,
    );
  });
});

describe("proxy visitor cookie", () => {
  it("sets an HTTP-only visitor cookie with a UUID when none is present", () => {
    const response = proxy(request("/requests/new"));
    const setCookie = visitorCookie(response);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(setCookie).toMatch(
      new RegExp(`${VISITOR_COOKIE}=[0-9a-f-]{36}`, "i"),
    );
    expect(setCookie?.toLowerCase()).toContain("httponly");
  });

  it("keeps an existing visitor cookie", () => {
    const existing = "11111111-1111-4111-8111-111111111111";
    const response = proxy(
      request("/requests", { cookie: `${VISITOR_COOKIE}=${existing}` }),
    );

    expect(visitorCookie(response)).toBeUndefined();
  });

  it("does not require admin auth on public pages", () => {
    delete process.env.ADMIN_PASSWORD;
    const response = proxy(request("/"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("proxy", () => {
  it("challenges unauthenticated requests with 401 and WWW-Authenticate", () => {
    const response = proxy(request("/admin"));

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("Basic");
  });

  it("lets requests with valid credentials through", () => {
    const response = proxy(
      request("/admin/settings", { authorization: basic("admin", "s3cret") }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects wrong credentials", () => {
    const response = proxy(
      request("/settings", { authorization: basic("admin", "wrong") }),
    );

    expect(response.status).toBe(401);
  });

  it("returns 503 and admits nobody when ADMIN_PASSWORD is unset", () => {
    delete process.env.ADMIN_PASSWORD;
    const response = proxy(
      request("/admin", { authorization: basic("admin", "") }),
    );

    expect(response.status).toBe(503);
  });
});
