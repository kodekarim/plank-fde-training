import { describe, expect, it } from "vitest";
import {
  hasRequestFilters,
  parseRequestFilters,
  requestFiltersSchema,
} from "./request-filters";

describe("parseRequestFilters", () => {
  it("keeps known team and status values", () => {
    expect(
      parseRequestFilters({ team: "finance", status: "in_progress" }),
    ).toEqual({
      team: "finance",
      status: "in_progress",
    });
  });

  it("ignores unknown values instead of failing", () => {
    expect(parseRequestFilters({ team: "legal", status: "archived" })).toEqual(
      {},
    );
  });

  it("ignores repeated parameters", () => {
    expect(parseRequestFilters({ team: ["operations", "finance"] })).toEqual(
      {},
    );
  });

  it("ignores parameters it does not know about", () => {
    expect(parseRequestFilters({ sort: "title", team: "support" })).toEqual({
      team: "support",
    });
  });

  it("returns no filters for an empty query string", () => {
    expect(parseRequestFilters({})).toEqual({});
  });

  it("matches the schema's own parse for valid input", () => {
    const raw = { team: "support" };
    expect(requestFiltersSchema.parse(raw)).toEqual(parseRequestFilters(raw));
  });
});

describe("hasRequestFilters", () => {
  it("is false when no filter is set and true when any is", () => {
    expect(hasRequestFilters({})).toBe(false);
    expect(hasRequestFilters({ team: "finance" })).toBe(true);
    expect(hasRequestFilters({ status: "open" })).toBe(true);
  });
});
