import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const DEFAULT_HOST = "https://us.posthog.com";
const DEFAULT_EVENT_LIMIT = 100;
const MAX_DEFINITION_PAGES = 20;

/** Injected PostHog project API access. Tests pass a fake `fetch`. */
export interface PostHogApi {
  fetch: typeof fetch;
  projectId: string;
  personalApiKey: string;
  host?: string;
}

type JsonObject = Record<string, unknown>;

interface EventsResponse {
  next?: string | null;
  results?: unknown[];
}

interface EventDefinitionsResponse {
  next?: string | null;
  results?: unknown[];
}

function jsonResult(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(value, null, 2),
      },
    ],
  };
}

function textResult(text: string) {
  return {
    content: [{ type: "text" as const, text }],
  };
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

async function runTool(action: () => Promise<unknown>, asText = false) {
  try {
    const value = await action();
    return asText && typeof value === "string"
      ? textResult(value)
      : jsonResult(value);
  } catch (error) {
    return errorResult(error);
  }
}

function apiHost(api: PostHogApi): string {
  return (api.host || DEFAULT_HOST).replace(/\/+$/, "");
}

function projectPath(api: PostHogApi, suffix: string): string {
  return `${apiHost(api)}/api/projects/${encodeURIComponent(api.projectId)}${suffix}`;
}

/** Drops PostHog internal `$` keys from an event property bag. */
export function stripInternalProperties(
  properties: unknown,
): Record<string, unknown> {
  if (
    !properties ||
    typeof properties !== "object" ||
    Array.isArray(properties)
  ) {
    return {};
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties as JsonObject)) {
    if (key.startsWith("$")) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function relevantEvent(raw: unknown) {
  const event = asObject(raw);
  return {
    id: event.id ?? null,
    event: event.event ?? null,
    distinctId: event.distinct_id ?? null,
    timestamp: event.timestamp ?? null,
    properties: stripInternalProperties(event.properties),
  };
}

async function apiGet(api: PostHogApi, url: string): Promise<unknown> {
  const response = await api.fetch(url, {
    headers: {
      Authorization: `Bearer ${api.personalApiKey}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `PostHog API request failed with status ${response.status}.`,
    );
  }

  return response.json();
}

function eventsUrl(
  api: PostHogApi,
  filters: {
    event?: string;
    visitorId?: string;
    after?: string;
    before?: string;
    limit?: number;
  },
): string {
  const url = new URL(projectPath(api, "/events/"));
  if (filters.event) url.searchParams.set("event", filters.event);
  if (filters.visitorId) url.searchParams.set("distinct_id", filters.visitorId);
  if (filters.after) url.searchParams.set("after", filters.after);
  if (filters.before) url.searchParams.set("before", filters.before);
  url.searchParams.set("limit", String(filters.limit ?? DEFAULT_EVENT_LIMIT));
  return url.toString();
}

async function listEvents(
  api: PostHogApi,
  filters: {
    event?: string;
    visitorId?: string;
    after?: string;
    before?: string;
    limit?: number;
  },
) {
  const body = (await apiGet(api, eventsUrl(api, filters))) as EventsResponse;
  const results = Array.isArray(body.results) ? body.results : [];
  return {
    count: results.length,
    events: results.map(relevantEvent),
  };
}

async function listEventDefinitions(api: PostHogApi) {
  const definitions: { name: string; lastSeenAt: string | null }[] = [];
  let url: string | null = (() => {
    const first = new URL(projectPath(api, "/event_definitions/"));
    first.searchParams.set("limit", "100");
    return first.toString();
  })();

  for (let page = 0; url && page < MAX_DEFINITION_PAGES; page++) {
    const body = (await apiGet(api, url)) as EventDefinitionsResponse;
    const results = Array.isArray(body.results) ? body.results : [];
    for (const raw of results) {
      const definition = asObject(raw);
      if (typeof definition.name !== "string" || definition.name === "")
        continue;
      definitions.push({
        name: definition.name,
        lastSeenAt:
          typeof definition.last_seen_at === "string"
            ? definition.last_seen_at
            : null,
      });
    }
    url = typeof body.next === "string" && body.next !== "" ? body.next : null;
  }

  return { count: definitions.length, events: definitions };
}

function minutesAgoIso(minutes: number, now = Date.now()): string {
  return new Date(now - minutes * 60_000).toISOString();
}

/**
 * Builds the PostHog MCP server. Tools: `get-events`, `get-event-definitions`,
 * `check-event-fired`. Every PostHog call goes through `api.fetch`.
 */
export function posthogServer(api: PostHogApi): McpServer {
  const server = new McpServer({ name: "workbot-posthog", version: "1.0.0" });

  server.registerTool(
    "get-events",
    {
      title: "List PostHog events",
      description:
        "List recent project events. Filter by event name, visitor ID, and ISO-8601 time range. Internal PostHog $ properties are omitted.",
      inputSchema: {
        event: z.string().min(1).max(200).optional(),
        visitorId: z.string().min(1).max(200).optional(),
        after: z.string().min(1).max(40).optional(),
        before: z.string().min(1).max(40).optional(),
      },
    },
    (filters) => runTool(() => listEvents(api, filters)),
  );

  server.registerTool(
    "get-event-definitions",
    {
      title: "List event definitions",
      description:
        "List every event name the project has seen, with the last time each event arrived.",
    },
    () => runTool(() => listEventDefinitions(api)),
  );

  server.registerTool(
    "check-event-fired",
    {
      title: "Check whether an event fired",
      description:
        "Say whether the named event fired in the last N minutes. Returns one sentence.",
      inputSchema: {
        event: z.string().min(1).max(200),
        minutes: z.number().int().positive().max(10_080),
      },
    },
    ({ event, minutes }) =>
      runTool(async () => {
        const { events } = await listEvents(api, {
          event,
          after: minutesAgoIso(minutes),
          limit: 1,
        });
        return events.length > 0
          ? `${event} fired in the last ${minutes} minutes.`
          : `${event} did not fire in the last ${minutes} minutes.`;
      }, true),
  );

  return server;
}
