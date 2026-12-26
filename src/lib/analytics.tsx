import { Suspense } from "react";
import { cookies } from "next/headers";
import { after, connection } from "next/server";
import { VISITOR_COOKIE } from "@/lib/visitor-cookie";

const POSTHOG_CAPTURE_PATH = "/capture/";
const DEFAULT_POSTHOG_INGEST_HOST = "https://us.i.posthog.com";

const ALLOWED_PROPERTY_KEYS = new Set([
  "requestId",
  "team",
  "status",
  "priority",
]);

export type AnalyticsProperties = {
  requestId?: string;
  team?: string;
  status?: string;
  priority?: string;
};

function posthogIngestHost(): string {
  // POSTHOG_HOST is the project API host used by the MCP server
  // (https://us.posthog.com). Capture must go to the ingestion host.
  return process.env.POSTHOG_INGEST_HOST || DEFAULT_POSTHOG_INGEST_HOST;
}

function sanitizeProperties(
  properties: AnalyticsProperties | Record<string, unknown> | undefined,
): Record<string, string> {
  if (!properties) return {};

  const safe: Record<string, string> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (!ALLOWED_PROPERTY_KEYS.has(key)) continue;
    if (typeof value !== "string" || value.length === 0) continue;
    safe[key] = value;
  }
  return safe;
}

async function sendCapture(
  key: string,
  event: string,
  distinctId: string,
  properties: Record<string, string>,
): Promise<void> {
  try {
    await fetch(`${posthogIngestHost()}${POSTHOG_CAPTURE_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        event,
        distinct_id: distinctId,
        properties: {
          ...properties,
          $process_person_profile: false,
        },
      }),
    });
  } catch {
    // Analytics must never break the request that triggered it.
  }
}

/**
 * Records a product event in PostHog after the response is sent.
 *
 * Does nothing when `POSTHOG_KEY` is unset. Failures are swallowed so a
 * down analytics endpoint cannot fail form submits, page views, or status
 * changes. Properties are limited to record identifiers, never personal data.
 */
export async function track(
  event: string,
  properties?: AnalyticsProperties,
): Promise<void> {
  try {
    const key = process.env.POSTHOG_KEY;
    if (!key) return;

    const distinctId = (await cookies()).get(VISITOR_COOKIE)?.value;
    if (!distinctId) return;

    const safeProperties = sanitizeProperties(properties);
    after(() => sendCapture(key, event, distinctId, safeProperties));
  } catch {
    // Missing request context or a failed schedule must not fail the caller.
  }
}

async function RequestFormViewed() {
  // Cookie reads and analytics run at request time, not during prerender.
  await connection();
  await track("request_form_viewed");
  return null;
}

/**
 * Records `request_form_viewed` without blocking the static shell. Cookie
 * access happens inside the Suspense boundary.
 */
export function Track() {
  return (
    <Suspense fallback={null}>
      <RequestFormViewed />
    </Suspense>
  );
}
