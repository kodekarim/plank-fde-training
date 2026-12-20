import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { initialRequestFormState } from "@/lib/requests/form-state";
import { RequestFormFields } from "./request-form";

const noop = () => {};

describe("RequestFormFields", () => {
  it("renders every field with its label and the schema options", () => {
    const html = renderToStaticMarkup(
      <RequestFormFields
        state={initialRequestFormState}
        action={noop}
        pending={false}
      />,
    );

    expect(html).toContain('for="title"');
    expect(html).toContain('for="details"');
    expect(html).toContain('for="team"');
    expect(html).toContain('for="priority"');
    for (const team of ["Operations", "Finance", "Support"]) {
      expect(html).toContain(`>${team}</option>`);
    }
    for (const priority of ["Low", "Medium", "High"]) {
      expect(html).toContain(`>${priority}</option>`);
    }
    expect(html).not.toContain('aria-invalid="true"');
  });

  it("shows each field error under its field and marks it invalid", () => {
    const html = renderToStaticMarkup(
      <RequestFormFields
        state={{
          values: { title: "", details: "x", team: "", priority: "low" },
          errors: {
            title: ["Title is required"],
            team: ["Choose a team"],
          },
        }}
        action={noop}
        pending={false}
      />,
    );

    expect(html).toContain('id="title-error"');
    expect(html).toContain("Title is required");
    expect(html).toContain('id="team-error"');
    expect(html).toContain("Choose a team");
    expect(html).not.toContain('id="details-error"');
    expect(html).toContain('aria-describedby="title-error"');
    expect(html).toContain('aria-invalid="true"');
  });

  it("keeps submitted values and disables submit while pending", () => {
    const html = renderToStaticMarkup(
      <RequestFormFields
        state={{
          values: {
            title: "Printer",
            details: "Jammed",
            team: "support",
            priority: "high",
          },
        }}
        action={noop}
        pending
      />,
    );

    expect(html).toContain('value="Printer"');
    expect(html).toContain("Submitting");
    expect(html).toContain("disabled");
  });
});
