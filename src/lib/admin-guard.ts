import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { isAuthorizedAdminHeader } from "@/lib/admin-auth";

/**
 * Second check behind `src/proxy.ts`. Call it from admin pages and layouts so
 * a page is still protected if the proxy matcher ever misses a route.
 */
export async function requireAdminRequest(): Promise<void> {
  const requestHeaders = await headers();
  const authorized = isAuthorizedAdminHeader(
    requestHeaders.get("authorization"),
    process.env.ADMIN_PASSWORD,
  );
  if (!authorized) notFound();
}
