import { describe, it, expect } from "vitest";
import { isAuthorizedAdminHeader } from "./admin-auth";

const basic = (user: string, pass: string) =>
  "Basic " + Buffer.from(`${user}:${pass}`, "utf8").toString("base64");

describe("isAuthorizedAdminHeader", () => {
  it("accepts the admin username and configured password", () => {
    expect(isAuthorizedAdminHeader(basic("admin", "s3cret"), "s3cret")).toBe(true);
  });

  it("rejects a wrong password or username", () => {
    expect(isAuthorizedAdminHeader(basic("admin", "nope"), "s3cret")).toBe(false);
    expect(isAuthorizedAdminHeader(basic("root", "s3cret"), "s3cret")).toBe(false);
  });

  it("rejects a missing header, a non-Basic scheme, and malformed base64", () => {
    expect(isAuthorizedAdminHeader(null, "s3cret")).toBe(false);
    expect(isAuthorizedAdminHeader("Bearer s3cret", "s3cret")).toBe(false);
    expect(isAuthorizedAdminHeader("Basic !!!", "s3cret")).toBe(false);
  });

  it("rejects a header without a username separator", () => {
    const noColon = "Basic " + Buffer.from("adminonly").toString("base64");
    expect(isAuthorizedAdminHeader(noColon, "adminonly")).toBe(false);
  });

  it("fails closed when no password is configured", () => {
    expect(isAuthorizedAdminHeader(basic("admin", ""), undefined)).toBe(false);
    expect(isAuthorizedAdminHeader(basic("admin", ""), "")).toBe(false);
  });

  it("accepts a password containing colons and non-ASCII characters", () => {
    expect(isAuthorizedAdminHeader(basic("admin", "a:b:é"), "a:b:é")).toBe(true);
  });
});
