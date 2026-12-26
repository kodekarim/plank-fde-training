import { connection } from "next/server";
import { getAppConfig } from "@/config";
import { query } from "@/lib/db";
import type { HealthResponse } from "./types";

const SHORT_SHA_LENGTH = 7;

export async function GET() {
  // Read the environment per request so each deployment reports its own values.
  await connection();
  const config = getAppConfig();
  const databaseOk = await checkDatabase();

  const body: HealthResponse = {
    app: config.appName,
    environment: config.environment,
    commit: config.gitCommitSha?.slice(0, SHORT_SHA_LENGTH) ?? "Not set",
    status: databaseOk ? "ok" : "unavailable",
    database: databaseOk ? "ok" : "unavailable",
  };
  return Response.json(body, { status: databaseOk ? 200 : 503 });
}

/** Runs `SELECT 1`. Returns false instead of throwing when the database cannot answer. */
async function checkDatabase(): Promise<boolean> {
  try {
    await query("SELECT 1");
    return true;
  } catch (error) {
    console.error("Health check: database unavailable", error);
    return false;
  }
}
