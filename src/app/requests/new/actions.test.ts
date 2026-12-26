import { beforeEach, describe, expect, it } from "vitest";
import { initialRequestFormState } from "@/lib/request-form-state";
import { listRequests } from "@/lib/requests";
import { submitRequest } from "./actions";
import { resetRequests } from "@/test/database";

function formDataFrom(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    formData.set(name, value);
  }
  return formData;
}

const validFields = {
  title: "  Laptop replacement  ",
  details: " My laptop fan is failing. ",
  team: "operations",
  priority: "high",
};

beforeEach(async () => {
  await resetRequests();
});

describe("submitRequest", () => {
  it("returns field errors and stores nothing when fields are invalid", async () => {
    const state = await submitRequest(
      initialRequestFormState,
      formDataFrom({ title: "   ", details: "", team: "", priority: "low" }),
    );

    expect(state.errors?.title).toEqual(["Title is required"]);
    expect(state.errors?.details).toEqual(["Details are required"]);
    expect(state.errors?.team).toEqual(["Choose a team"]);
    expect(state.errors?.priority).toBeUndefined();
    expect(state.values.title).toBe("   ");
    expect(await listRequests()).toHaveLength(0);
  });

  it("returns an error for an unknown team", async () => {
    const state = await submitRequest(
      initialRequestFormState,
      formDataFrom({ ...validFields, team: "legal" }),
    );

    expect(state.errors?.team).toEqual(["Choose a team"]);
  });

  it("stores the trimmed request and redirects to the list on success", async () => {
    await expect(
      submitRequest(initialRequestFormState, formDataFrom(validFields)),
    ).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });

    const [stored] = await listRequests();
    expect(await listRequests()).toHaveLength(1);
    expect(stored.title).toBe("Laptop replacement");
    expect(stored.details).toBe("My laptop fan is failing.");
    expect(stored.team).toBe("operations");
    expect(stored.priority).toBe("high");
  });

  it("defaults priority to low when the field is missing", async () => {
    await expect(
      submitRequest(
        initialRequestFormState,
        formDataFrom({ title: "Printer", details: "Jammed", team: "support" }),
      ),
    ).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });

    expect((await listRequests())[0].priority).toBe("low");
  });
});
