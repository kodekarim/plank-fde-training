import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { posthogServer } from "./posthog";

// Stdio entry point for the PostHog MCP server. Started by `.mcp.json` with
// the POSTHOG_* values loaded from .env.local.
async function main(): Promise<void> {
  const projectId = process.env.POSTHOG_PROJECT_ID;
  const personalApiKey = process.env.POSTHOG_PERSONAL_KEY;

  if (!projectId || !personalApiKey) {
    console.error(
      "POSTHOG_PROJECT_ID and POSTHOG_PERSONAL_KEY must be set in .env.local.",
    );
    process.exit(1);
  }

  const server = posthogServer({
    fetch,
    projectId,
    personalApiKey,
    host: process.env.POSTHOG_HOST,
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

void main();
