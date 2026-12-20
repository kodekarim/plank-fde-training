import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminNav } from "./admin-nav";

let currentPath = "/admin";
vi.mock("next/navigation", () => ({ usePathname: () => currentPath }));

describe("AdminNav", () => {
  it("links to the overview and settings", () => {
    const html = renderToStaticMarkup(<AdminNav />);

    expect(html).toContain('href="/admin"');
    expect(html).toContain('href="/admin/settings"');
    expect(html).toContain(">Overview<");
    expect(html).toContain(">Settings<");
  });

  it("marks the current page with aria-current", () => {
    currentPath = "/admin/settings";
    const html = renderToStaticMarkup(<AdminNav />);

    const anchors = html.match(/<a [^>]*>/g) ?? [];
    const settings = anchors.find((a) => a.includes('href="/admin/settings"'));
    const overview = anchors.find((a) => a.includes('href="/admin"'));
    expect(settings).toContain('aria-current="page"');
    expect(overview).not.toContain("aria-current");
  });
});
