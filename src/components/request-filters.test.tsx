import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RequestFilters, buildRequestsHref } from "./request-filters";

/** Returns every opening <a> tag in the markup. */
const anchors = (html: string) => html.match(/<a [^>]*>/g) ?? [];

/** Returns the anchor whose visible text is exactly `text` and whose href is `href`. */
const anchorFor = (html: string, text: string, href: string) =>
  html
    .match(new RegExp(`<a [^>]*>${text}</a>`, "g"))
    ?.find((a) => a.includes(`href="${href}"`)) ?? "";

describe("buildRequestsHref", () => {
  it("returns the bare path when no filters are set", () => {
    expect(buildRequestsHref({})).toBe("/requests");
  });

  it("includes only the filters that are set", () => {
    expect(buildRequestsHref({ team: "finance" })).toBe(
      "/requests?team=finance",
    );
    expect(buildRequestsHref({ team: "finance", status: "done" })).toBe(
      "/requests?team=finance&status=done",
    );
  });
});

describe("RequestFilters", () => {
  it("renders an All link plus one link per team and status", () => {
    const html = renderToStaticMarkup(<RequestFilters filters={{}} />);

    // Two rows, each with All + options: team (1 + 3) and status (1 + 3).
    expect(anchors(html)).toHaveLength(8);
    expect(anchorFor(html, "Operations", "/requests?team=operations")).not.toBe(
      "",
    );
    expect(anchorFor(html, "Support", "/requests?team=support")).not.toBe("");
    expect(
      anchorFor(html, "In progress", "/requests?status=in_progress"),
    ).not.toBe("");
  });

  it("keeps the other filter when a link changes one", () => {
    const html = renderToStaticMarkup(
      <RequestFilters filters={{ team: "finance" }} />,
    );

    expect(
      anchorFor(html, "Done", "/requests?team=finance&amp;status=done"),
    ).not.toBe("");
  });

  it("drops a filter from the URL when its All link is used", () => {
    const html = renderToStaticMarkup(
      <RequestFilters filters={{ team: "finance", status: "done" }} />,
    );

    expect(anchorFor(html, "All", "/requests?status=done")).not.toBe("");
    expect(anchorFor(html, "All", "/requests?team=finance")).not.toBe("");
  });

  it("marks only the chosen option as current", () => {
    const html = renderToStaticMarkup(
      <RequestFilters filters={{ team: "support" }} />,
    );

    expect(anchorFor(html, "Support", "/requests?team=support")).toContain(
      'aria-current="true"',
    );
    expect(
      anchorFor(html, "Operations", "/requests?team=operations"),
    ).not.toContain("aria-current");
    // With no status set, the Status row's All is current.
    expect(anchorFor(html, "All", "/requests?team=support")).toContain(
      'aria-current="true"',
    );
  });

  it("marks All current in both rows when no filter is set", () => {
    const html = renderToStaticMarkup(<RequestFilters filters={{}} />);

    expect(
      anchors(html).filter((a) => a.includes("aria-current")),
    ).toHaveLength(2);
  });
});
