import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdminHeader } from "@/lib/admin-auth";
import { VISITOR_COOKIE } from "@/lib/visitor-cookie";

const VISITOR_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

function isAdminPath(pathname: string): boolean {
  return (
    pathname === "/settings" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

function cookieHeader(request: NextRequest): string {
  return request.cookies
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
}

/**
 * Ensures the request carries a visitor cookie, forwarding a newly generated
 * id on this request so Server Components can read it immediately.
 */
function ensureVisitorId(request: NextRequest): {
  visitorId: string;
  created: boolean;
  requestHeaders: Headers;
} {
  const existing = request.cookies.get(VISITOR_COOKIE)?.value;
  if (existing) {
    return {
      visitorId: existing,
      created: false,
      requestHeaders: new Headers(request.headers),
    };
  }

  const visitorId = crypto.randomUUID();
  request.cookies.set(VISITOR_COOKIE, visitorId);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("cookie", cookieHeader(request));
  return { visitorId, created: true, requestHeaders };
}

function withVisitorCookie(
  response: NextResponse,
  visitorId: string,
  created: boolean,
): NextResponse {
  if (created) {
    response.cookies.set(VISITOR_COOKIE, visitorId, VISITOR_COOKIE_OPTIONS);
  }
  return response;
}

function adminResponse(
  request: NextRequest,
  requestHeaders: Headers,
): NextResponse {
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedPassword) {
    return new NextResponse("Admin access is not configured.", { status: 503 });
  }

  if (
    isAuthorizedAdminHeader(
      request.headers.get("authorization"),
      expectedPassword,
    )
  ) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="WorkBot", charset="UTF-8"' },
  });
}

/**
 * Assigns a visitor id for analytics and requires HTTP Basic auth for the
 * admin console and the settings page. Credentials: username `admin`,
 * password from the `ADMIN_PASSWORD` env var.
 */
export function proxy(request: NextRequest) {
  const { visitorId, created, requestHeaders } = ensureVisitorId(request);
  const pathname = request.nextUrl.pathname;

  const response = isAdminPath(pathname)
    ? adminResponse(request, requestHeaders)
    : NextResponse.next({
        request: { headers: requestHeaders },
      });

  return withVisitorCookie(response, visitorId, created);
}

export const config = {
  matcher: ["/((?!api|_next|favicon.ico).*)"],
};
