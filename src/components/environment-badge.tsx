import type { DeploymentEnvironment } from "@/config";

const styles: Record<DeploymentEnvironment, string> = {
  development:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  preview: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  production:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

const labels: Record<DeploymentEnvironment, string> = {
  development: "Development",
  preview: "Preview",
  production: "Production",
};

export function EnvironmentBadge({
  environment,
}: {
  environment: DeploymentEnvironment;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${styles[environment]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {labels[environment]}
    </span>
  );
}
