import { connection } from "next/server";
import { Suspense } from "react";
import { EnvironmentBadge } from "@/components/environment-badge";
import { SiteHeader } from "@/components/site-header";
import { getAppConfig } from "@/config";

export default function SettingsPage() {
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

async function ConfigDetails() {
  // Environment values are read per request so each deployment reports its own.
  await connection();
  const config = getAppConfig();

  const rows: { label: string; value: string | null }[] = [
    { label: "Application", value: config.appName },
    { label: "Version", value: config.appVersion },
    { label: "Deployment URL", value: config.deploymentUrl },
    { label: "Git commit", value: config.gitCommitSha },
  ];

  return (
    <section className="mt-10 rounded-2xl border border-black/[.08] bg-background dark:border-white/[.145]">
      <div className="flex items-center justify-between gap-4 border-b border-black/[.08] p-6 dark:border-white/[.145]">
        <div>
          <h2 className="text-sm font-medium text-zinc-500">Environment</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Set by the hosting platform at build or start time.
          </p>
        </div>
        <EnvironmentBadge environment={config.environment} />
      </div>

      <dl className="divide-y divide-black/[.08] dark:divide-white/[.145]">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 p-6 sm:grid-cols-3 sm:gap-4"
          >
            <dt className="text-sm font-medium text-zinc-500">{row.label}</dt>
            <dd className="break-all font-mono text-sm sm:col-span-2">
              {row.value ?? "Not set"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
