import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { StoredRequest } from "@/lib/requests/store";
import { RequestDetails } from "./request-details";

const request: StoredRequest = {
  id: "req-42",
  title: "Laptop replacement",
  details: "Fan is failing.\nIt gets loud under load.",
  team: "operations",
  priority: "high",
  status: "in_progress",
  createdAt: "2026-12-20T10:00:00.000Z",
};

describe("RequestDetails", () => {
  it("renders every field of the request", () => {
    const html = renderToStaticMarkup(<RequestDetails request={request} />);

    expect(html).toContain("Fan is failing.");
    expect(html).toContain("It gets loud under load.");
    expect(html).toContain("2026-12-20T10:00:00.000Z");
    expect(html).toContain("req-42");
  });

  it("renders team, priority and status badges", () => {
    const html = renderToStaticMarkup(<RequestDetails request={request} />);

    expect(html).toContain(">Operations<");
    expect(html).toContain(">High<");
    expect(html).toContain(">In progress<");
  });
});
