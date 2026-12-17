import { connection } from "next/server";
import { getAppConfig } from "@/config";

const SHORT_SHA_LENGTH = 7;

export async function GET() {
  // Read the environment per request so each deployment reports its own values.
  await connection();
  const config = getAppConfig();

  return Response.json({
    app: config.appName,
    environment: config.environment,
    commit: config.gitCommitSha?.slice(0, SHORT_SHA_LENGTH) ?? "Not set",
    status: "ok",
  });
}
