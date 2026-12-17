import packageJson from "../package.json";

/**
 * Central application configuration.
 *
 * Only non-secret values belong here. Anything displayed on the Settings page
 * is visible to anyone who can reach the deployment.
 */

export const APP_NAME = "WorkBot";

export type DeploymentEnvironment = "development" | "preview" | "production";

export interface AppConfig {
  appName: string;
  appVersion: string;
  environment: DeploymentEnvironment;
  deploymentUrl: string | null;
  gitCommitSha: string | null;
}

/**
 * Resolves the deployment environment.
 *
 * On Vercel, `VERCEL_ENV` is authoritative. Elsewhere, `next dev` means
 * development and any other build or start means production.
 */
export function resolveEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): DeploymentEnvironment {
  const vercelEnv = env.VERCEL_ENV;
  if (
    vercelEnv === "development" ||
    vercelEnv === "preview" ||
    vercelEnv === "production"
  ) {
    return vercelEnv;
  }
  return env.NODE_ENV === "development" ? "development" : "production";
}

/**
 * Reads configuration from the environment. Call this at request time, not at
 * module load, so the values reflect the running deployment.
 */
export function getAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    appName: APP_NAME,
    appVersion: packageJson.version,
    environment: resolveEnvironment(env),
    deploymentUrl: env.VERCEL_URL ? `https://${env.VERCEL_URL}` : null,
    gitCommitSha: env.VERCEL_GIT_COMMIT_SHA || null,
  };
}
