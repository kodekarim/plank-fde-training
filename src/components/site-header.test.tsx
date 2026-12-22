import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  it("renders the expected navigation", () => {
    const html = renderToStaticMarkup(<SiteHeader />);

    expect(html).toContain("WorkBot");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/settings"');
    expect(html).toContain('href="/requests"');
    expect(html).toContain('href="/policies"');
  });
});
