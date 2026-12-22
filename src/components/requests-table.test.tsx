import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { StoredRequest } from "@/lib/requests/store";
import { RequestsTable } from "./requests-table";

const base: StoredRequest = {
  id: "1",
  title: "Laptop replacement",
  details: "Fan is failing",
  team: "operations",
  priority: "high",
  status: "open",
  createdAt: "2026-12-20T10:00:00.000Z",
};

describe("RequestsTable", () => {
  it("renders an empty state with a link to the intake form", () => {
    const html = renderToStaticMarkup(<RequestsTable requests={[]} />);

    expect(html).toContain("No requests yet.");
    expect(html).toContain('href="/requests/new"');
    expect(html).not.toContain("<table");
  });

  it("explains an empty filtered result and links to clear filters", () => {
    const html = renderToStaticMarkup(<RequestsTable requests={[]} filtered />);

    expect(html).toContain("No requests match these filters.");
    expect(html).toContain('href="/requests"');
    expect(html).not.toContain("No requests yet.");
  });

  it("renders a row per request in the order given, with badges", () => {
    const html = renderToStaticMarkup(
      <RequestsTable
        requests={[
          { ...base, id: "2", title: "Newest", status: "in_progress" },
          { ...base, id: "1", title: "Oldest", priority: "low" },
        ]}
      />,
    );

    expect(html.indexOf("Newest")).toBeLessThan(html.indexOf("Oldest"));
    expect(html).toContain("<table");
    expect(html).toContain("In progress");
    expect(html).toContain("Low");
    expect(html).toContain("2026-12-20");
    expect(html).toContain("Operations");
    expect(html).not.toContain("No requests yet.");
  });

  it("links each request title to its detail page", () => {
    const html = renderToStaticMarkup(
      <RequestsTable requests={[{ ...base, id: "abc-123" }]} />,
    );

    expect(html).toContain('href="/requests/abc-123"');
    expect(html).toContain(">Laptop replacement</a>");
  });

  it("shows the placeholder open status for new requests", () => {
    const html = renderToStaticMarkup(<RequestsTable requests={[base]} />);

    expect(html).toContain(">Open<");
  });
});
