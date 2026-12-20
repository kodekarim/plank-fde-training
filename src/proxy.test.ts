import { afterEach, beforeEach, describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const ORIGINAL = process.env.ADMIN_PASSWORD;

function request(path: string, authorization?: string): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    headers: authorization ? { authorization } : undefined,
  });
}

const basic = (user: string, pass: string) =>
  "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");

beforeEach(() => {
  process.env.ADMIN_PASSWORD = "s3cret";
});

afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = ORIGINAL;
});

describe("proxy", () => {
  it("challenges unauthenticated requests with 401 and WWW-Authenticate", () => {
    const response = proxy(request("/admin"));

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("Basic");
  });

  it("lets requests with valid credentials through", () => {
    const response = proxy(request("/admin/settings", basic("admin", "s3cret")));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects wrong credentials", () => {
    const response = proxy(request("/settings", basic("admin", "wrong")));

    expect(response.status).toBe(401);
  });

  it("returns 503 and admits nobody when ADMIN_PASSWORD is unset", () => {
    delete process.env.ADMIN_PASSWORD;
    const response = proxy(request("/admin", basic("admin", "")));

    expect(response.status).toBe(503);
  });
});
