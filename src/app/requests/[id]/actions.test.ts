import { beforeEach, describe, expect, it, vi } from "vitest";
import { refresh } from "next/cache";
import { initialRequestStatusState } from "@/lib/request-form-state";
import { createRequest, getRequest } from "@/lib/requests";
import { changeRequestStatus } from "./actions";
import { resetRequests } from "@/test/database";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));

function formDataFrom(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    formData.set(name, value);
  }
  return formData;
}

const valid = {
  title: "Laptop replacement",
  details: "My laptop fan is failing.",
  team: "operations" as const,
};

beforeEach(async () => {
  await resetRequests();
  vi.mocked(refresh).mockClear();
});

describe("changeRequestStatus", () => {
  it("updates the status and refreshes the route", async () => {
    const created = await createRequest(valid);

    const state = await changeRequestStatus(
      initialRequestStatusState,
      formDataFrom({ id: created.id, status: "done" }),
    );

    expect(state).toEqual({});
    expect((await getRequest(created.id))?.status).toBe("done");
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("rejects a status outside the schema and changes nothing", async () => {
    const created = await createRequest(valid);

    const state = await changeRequestStatus(
      initialRequestStatusState,
      formDataFrom({ id: created.id, status: "archived" }),
    );

    expect(state.error).toBe("Choose a valid status");
    expect((await getRequest(created.id))?.status).toBe("open");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("rejects a missing status", async () => {
    const created = await createRequest(valid);

    const state = await changeRequestStatus(
      initialRequestStatusState,
      formDataFrom({ id: created.id }),
    );

    expect(state.error).toBe("Choose a valid status");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns an error when the request does not exist", async () => {
    const state = await changeRequestStatus(
      initialRequestStatusState,
      formDataFrom({ id: "missing", status: "done" }),
    );

    expect(state.error).toBe("This request no longer exists");
    expect(refresh).not.toHaveBeenCalled();
  });
});
