// Reads request headers for the auth check, so it renders per request.
export const instant = false;

import { AdminNav } from "@/components/admin-nav";
import { requireAdminRequest } from "@/lib/admin-guard";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminRequest();

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground md:flex-row">
      <AdminNav />
      <main className="flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
