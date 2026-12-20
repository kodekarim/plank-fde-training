import { Suspense } from "react";
import { ConfigDetails } from "@/components/config-details";

export default function AdminSettingsPage() {
  return (
    <div>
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
    </div>
  );
}
