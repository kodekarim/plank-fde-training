import { beforeEach, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import {
  createRequest,
  getRequest,
  listRequests,
  listRequestsNewestFirst,
} from "./service";
import { requestSchema } from "./schema";

const valid = {
  title: "Laptop replacement",
  details: "My laptop fan is failing.",
  team: "operations" as const,
};

beforeEach(() => {
  globalThis.__workbotRequests = [];
});

describe("request schema", () => {
  it("trims title and details before validating", () => {
    const parsed = requestSchema.parse({
      ...valid,
      title: "  Laptop replacement  ",
      details: "\n My laptop fan is failing. \t",
    });

    expect(parsed.title).toBe("Laptop replacement");
    expect(parsed.details).toBe("My laptop fan is failing.");
  });

  it("defaults priority to low", () => {
    expect(requestSchema.parse(valid).priority).toBe("low");
  });

  it("keeps an explicit priority", () => {
    expect(requestSchema.parse({ ...valid, priority: "high" }).priority).toBe(
      "high",
    );
  });
});

describe("createRequest", () => {
  it("trims input, applies defaults, and assigns id and createdAt", () => {
    const request = createRequest({
      ...valid,
      title: "  Laptop replacement ",
      details: " My laptop fan is failing ",
    });

    expect(request.title).toBe("Laptop replacement");
    expect(request.details).toBe("My laptop fan is failing");
    expect(request.priority).toBe("low");
    expect(request.id).toEqual(expect.any(String));
    expect(Number.isNaN(Date.parse(request.createdAt))).toBe(false);
  });

  it("rejects a title that is empty or whitespace only", () => {
    expect(() => createRequest({ ...valid, title: "" })).toThrow(ZodError);
    expect(() => createRequest({ ...valid, title: "   " })).toThrow(ZodError);
  });

  it("rejects details that are empty or whitespace only", () => {
    expect(() => createRequest({ ...valid, details: "" })).toThrow(ZodError);
    expect(() => createRequest({ ...valid, details: " \n " })).toThrow(
      ZodError,
    );
  });

  it("rejects a team outside operations, finance, and support", () => {
    expect(() =>
      createRequest({ ...valid, team: "legal" as unknown as "operations" }),
    ).toThrow(ZodError);
  });

  it("rejects an unknown priority", () => {
    expect(() =>
      createRequest({ ...valid, priority: "urgent" as unknown as "low" }),
    ).toThrow(ZodError);
  });

  it("stores nothing when input is invalid", () => {
    expect(() => createRequest({ ...valid, title: "" })).toThrow();
    expect(listRequests()).toHaveLength(0);
  });
});

describe("listRequests", () => {
  it("returns created requests in insertion order", () => {
    const first = createRequest({ ...valid, title: "First" });
    const second = createRequest({
      ...valid,
      title: "Second",
      team: "finance",
    });

    expect(listRequests()).toEqual([first, second]);
  });

  it("returns a copy, so callers cannot mutate the store", () => {
    createRequest(valid);
    listRequests().pop();

    expect(listRequests()).toHaveLength(1);
  });

  it("reads from the shared globalThis store", () => {
    createRequest(valid);

    expect(globalThis.__workbotRequests).toHaveLength(1);
  });
});

describe("request status placeholder", () => {
  it("defaults status to open", () => {
    expect(createRequest(valid).status).toBe("open");
  });
});

describe("listRequestsNewestFirst", () => {
  it("returns the most recently created request first", () => {
    const first = createRequest({ ...valid, title: "First" });
    const second = createRequest({ ...valid, title: "Second" });

    expect(listRequestsNewestFirst()).toEqual([second, first]);
    expect(listRequests()).toEqual([first, second]);
  });
});

describe("getRequest", () => {
  it("returns the stored request with the given id", () => {
    const first = createRequest({ ...valid, title: "First" });
    createRequest({ ...valid, title: "Second" });

    expect(getRequest(first.id)).toEqual(first);
  });

  it("returns undefined for an unknown id", () => {
    createRequest(valid);

    expect(getRequest("missing-id")).toBeUndefined();
  });
});
