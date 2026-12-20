import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AdminLayout from "./layout";

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
let authorization: string | null = null;

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  notFound: () => notFound(),
}));
vi.mock("next/headers", () => ({
  headers: async () => ({ get: (name: string) => (name === "authorization" ? authorization : null) }),
}));

const ORIGINAL = process.env.ADMIN_PASSWORD;
const basic = (user: string, pass: string) =>
  "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");

beforeEach(() => {
  process.env.ADMIN_PASSWORD = "s3cret";
  authorization = basic("admin", "s3cret");
  notFound.mockClear();
});

afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = ORIGINAL;
});

describe("AdminLayout", () => {
  it("renders the side navigation around page content for an authorized request", async () => {
    const html = renderToStaticMarkup(
      await AdminLayout({ children: <p>Page content</p> }),
    );

    expect(html).toContain('aria-label="Admin"');
    expect(html).toContain('href="/admin/settings"');
    expect(html).toContain("<main");
    expect(html).toContain("Page content");
    expect(notFound).not.toHaveBeenCalled();
  });

  it("hides the console with notFound when the request is not authorized", async () => {
    authorization = null;

    await expect(
      AdminLayout({ children: <p>Secret</p> }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });
});
