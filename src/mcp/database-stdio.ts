import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createPostgresReadOnlyQuery, databaseServer } from "./database";

// Stdio entry point for the read-only database MCP server. Started by
// `.mcp.json` with DATABASE_URL loaded from .env.local.
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;

  if (!url || !/^postgres(ql)?:\/\//.test(url)) {
    console.error(
      "DATABASE_URL must be a postgres:// or postgresql:// URL in .env.local. memory:// is not supported here.",
    );
    process.exit(1);
  }

  const query = createPostgresReadOnlyQuery(url);
  const server = databaseServer(query);
  const transport = new StdioServerTransport();
  await server.connect(transport);

  const shutdown = async (): Promise<void> => {
    await query.close();
    process.exit(0);
  };
  process.stdin.on("end", () => void shutdown());
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

void main();
