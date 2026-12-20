// Reads request headers for the auth check, so it renders per request.
export const instant = false;

import { Suspense } from "react";
import { ConfigDetails } from "@/components/config-details";
import { SiteHeader } from "@/components/site-header";
import { requireAdminRequest } from "@/lib/admin-guard";

export default async function SettingsPage() {
  await requireAdminRequest();

  return (
    <div className="flex flex-1 flex-col bg-background font-sans text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Read-only view of the configuration this deployment is running with.
        </p>

        <Suspense
          fallback={
            <p className="mt-10 text-sm text-zinc-500">Loading configuration…</p>
          }
        >
          <ConfigDetails />
        </Suspense>
      </main>
    </div>
  );
}
