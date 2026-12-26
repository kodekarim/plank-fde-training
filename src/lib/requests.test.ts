import { beforeEach, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { resetRequests } from "@/test/database";
import {
  createRequest,
  getRequest,
  listRequests,
  updateRequest,
} from "./requests";
import { requestSchema, storedRequestSchema } from "./request-model";

const valid = {
  title: "Laptop replacement",
  details: "My laptop fan is failing.",
  team: "operations" as const,
};

beforeEach(async () => {
  await resetRequests();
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
  it("trims input, applies defaults, and assigns a UUID id and createdAt", async () => {
    const request = await createRequest({
      ...valid,
      title: "  Laptop replacement ",
      details: " My laptop fan is failing ",
    });

    expect(request.title).toBe("Laptop replacement");
    expect(request.details).toBe("My laptop fan is failing");
    expect(request.priority).toBe("low");
    expect(request.status).toBe("open");
    expect(request.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(Number.isNaN(Date.parse(request.createdAt))).toBe(false);
  });

  it("rejects a title that is empty or whitespace only", async () => {
    await expect(createRequest({ ...valid, title: "" })).rejects.toThrow(
      ZodError,
    );
    await expect(createRequest({ ...valid, title: "   " })).rejects.toThrow(
      ZodError,
    );
  });

  it("rejects details that are empty or whitespace only", async () => {
    await expect(createRequest({ ...valid, details: "" })).rejects.toThrow(
      ZodError,
    );
    await expect(createRequest({ ...valid, details: " \n " })).rejects.toThrow(
      ZodError,
    );
  });

  it("rejects a team outside operations, finance, and support", async () => {
    await expect(
      createRequest({ ...valid, team: "legal" as unknown as "operations" }),
    ).rejects.toThrow(ZodError);
  });

  it("rejects an unknown priority", async () => {
    await expect(
      createRequest({ ...valid, priority: "urgent" as unknown as "low" }),
    ).rejects.toThrow(ZodError);
  });

  it("rejects a status outside the schema", async () => {
    await expect(
      createRequest({ ...valid, status: "closed" as unknown as "open" }),
    ).rejects.toThrow(ZodError);
  });

  it("stores nothing when input is invalid", async () => {
    await expect(createRequest({ ...valid, title: "" })).rejects.toThrow();
    expect(await listRequests()).toHaveLength(0);
  });
});

describe("listRequests", () => {
  it("returns the most recently created request first", async () => {
    const first = await createRequest({ ...valid, title: "First" });
    const second = await createRequest({ ...valid, title: "Second" });

    expect(await listRequests()).toEqual([second, first]);
  });

  it("returns an empty list when nothing has been filed", async () => {
    expect(await listRequests()).toEqual([]);
  });

  it("filters by team and status together", async () => {
    const ops = await createRequest({ ...valid, title: "Ops open" });
    await createRequest({ ...valid, title: "Finance open", team: "finance" });
    const done = await createRequest({ ...valid, title: "Ops done" });
    await updateRequest(done.id, { status: "done" });

    expect(
      (await listRequests({ team: "operations" })).map((r) => r.id),
    ).toEqual([done.id, ops.id]);
    expect(
      (await listRequests({ team: "operations", status: "done" })).map(
        (r) => r.id,
      ),
    ).toEqual([done.id]);
    expect(
      (await listRequests({ status: "in_progress" })).map((r) => r.id),
    ).toEqual([]);
  });

  it("returns rows that pass the stored request schema", async () => {
    await createRequest(valid);

    for (const request of await listRequests()) {
      expect(storedRequestSchema.safeParse(request).success).toBe(true);
    }
  });
});

describe("getRequest", () => {
  it("returns the stored request with the given id", async () => {
    const created = await createRequest(valid);

    expect(await getRequest(created.id)).toEqual(created);
  });

  it("returns undefined for a well-formed id that does not exist", async () => {
    await createRequest(valid);

    expect(
      await getRequest("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
  });

  it("returns undefined for an id that is not a UUID", async () => {
    await createRequest(valid);

    expect(await getRequest("missing")).toBeUndefined();
    expect(await getRequest("")).toBeUndefined();
    expect(await getRequest("1; DROP TABLE requests")).toBeUndefined();
  });
});

describe("updateRequest", () => {
  it("sets the status of the stored request and returns it", async () => {
    const created = await createRequest(valid);

    const updated = await updateRequest(created.id, { status: "in_progress" });

    expect(updated?.status).toBe("in_progress");
    expect((await getRequest(created.id))?.status).toBe("in_progress");
  });

  it("returns undefined and changes nothing for an unknown id", async () => {
    const created = await createRequest(valid);

    expect(
      await updateRequest("00000000-0000-4000-8000-000000000000", {
        status: "done",
      }),
    ).toBeUndefined();
    expect(await updateRequest("missing", { status: "done" })).toBeUndefined();
    expect((await getRequest(created.id))?.status).toBe("open");
  });

  it("rejects a status outside the schema", async () => {
    const created = await createRequest(valid);

    await expect(
      updateRequest(created.id, { status: "archived" as unknown as "done" }),
    ).rejects.toThrow(ZodError);
    expect((await getRequest(created.id))?.status).toBe("open");
  });
});
