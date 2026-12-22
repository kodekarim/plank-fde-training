import { beforeEach, describe, expect, it } from "vitest";
import {
  filterRequests,
  hasRequestFilters,
  parseRequestFilters,
  requestFiltersSchema,
} from "./filters";
import { createRequest, listRequestsNewestFirst } from "./service";
import type { StoredRequest } from "./store";

const base: StoredRequest = {
  id: "1",
  title: "Laptop replacement",
  details: "Fan is failing",
  team: "operations",
  priority: "low",
  status: "open",
  createdAt: "2026-12-20T10:00:00.000Z",
};

const requests: StoredRequest[] = [
  { ...base, id: "1", team: "operations", status: "open" },
  { ...base, id: "2", team: "finance", status: "done" },
  { ...base, id: "3", team: "operations", status: "done" },
];

beforeEach(() => {
  globalThis.__workbotRequests = [];
});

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

describe("filterRequests", () => {
  it("returns every request when no filters are set", () => {
    expect(filterRequests(requests, {})).toHaveLength(3);
  });

  it("filters by team", () => {
    expect(
      filterRequests(requests, { team: "operations" }).map((r) => r.id),
    ).toEqual(["1", "3"]);
  });

  it("filters by status", () => {
    expect(
      filterRequests(requests, { status: "done" }).map((r) => r.id),
    ).toEqual(["2", "3"]);
  });

  it("combines team and status with AND", () => {
    expect(
      filterRequests(requests, { team: "operations", status: "done" }).map(
        (r) => r.id,
      ),
    ).toEqual(["3"]);
  });
});

describe("hasRequestFilters", () => {
  it("is false when no filter is set and true when any is", () => {
    expect(hasRequestFilters({})).toBe(false);
    expect(hasRequestFilters({ team: "finance" })).toBe(true);
    expect(hasRequestFilters({ status: "open" })).toBe(true);
  });
});

describe("listRequestsNewestFirst with filters", () => {
  it("applies filters and keeps newest first", () => {
    createRequest({ title: "A", details: "a", team: "operations" });
    createRequest({ title: "B", details: "b", team: "finance" });
    createRequest({ title: "C", details: "c", team: "operations" });

    const titles = listRequestsNewestFirst({ team: "operations" }).map(
      (r) => r.title,
    );
    expect(titles).toEqual(["C", "A"]);
  });

  it("returns everything when no filters are given", () => {
    createRequest({ title: "A", details: "a", team: "operations" });
    createRequest({ title: "B", details: "b", team: "finance" });

    expect(listRequestsNewestFirst()).toHaveLength(2);
  });
});
