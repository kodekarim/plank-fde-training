import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { initialRequestStatusState } from "@/lib/requests/form-state";
import { RequestStatusActionsFields } from "./request-status-actions";

const noop = () => {};

function render(
  currentStatus: "open" | "in_progress" | "done",
  state = initialRequestStatusState,
) {
  return renderToStaticMarkup(
    <RequestStatusActionsFields
      requestId="req-1"
      currentStatus={currentStatus}
      state={state}
      action={noop}
      pending={false}
    />,
  );
}

describe("RequestStatusActionsFields", () => {
  it("renders a button for every status except the current one", () => {
    const html = render("open");

    expect(html).toContain('value="in_progress"');
    expect(html).toContain('value="done"');
    expect(html).not.toContain('value="open"');
    expect(html).toContain("Mark as in progress");
    expect(html).toContain("Mark as done");
  });

  it("submits the request id with the form", () => {
    expect(render("done")).toContain('name="id" value="req-1"');
  });

  it("shows the error when a change was rejected", () => {
    const html = render("open", { error: "Choose a valid status" });

    expect(html).toContain('role="alert"');
    expect(html).toContain("Choose a valid status");
  });

  it("shows no alert when there is no error", () => {
    expect(render("open")).not.toContain('role="alert"');
  });
});
