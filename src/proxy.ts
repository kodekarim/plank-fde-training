import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdminHeader } from "@/lib/admin-auth";

/**
 * Requires HTTP Basic auth for the admin console and the settings page.
 * Credentials: username `admin`, password from the `ADMIN_PASSWORD` env var.
 */
export function proxy(request: NextRequest) {
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedPassword) {
    return new NextResponse("Admin access is not configured.", { status: 503 });
  }

  if (isAuthorizedAdminHeader(request.headers.get("authorization"), expectedPassword)) {
    return NextResponse.next();
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="WorkBot", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/admin/:path*", "/settings"],
};
