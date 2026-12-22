<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Public website

This folder is the WorkBot public marketing site (`workbot-site`). It tells visitors what WorkBot does and presents the product's capabilities.

## Purpose and responsibilities

- Serve a public landing page that explains WorkBot in plain language.
- Keep its own Next.js, TypeScript, and ESLint configuration.
- Run independently on port 3001 with `pnpm --filter workbot-site dev`.
- Stay free of secrets, API keys, and environment variables.

## What this is not

- Not the WorkBot application.
- Not the WorkBot backend or API.
- Not a place for request handling, admin tools, or authenticated product flows.

Keep this site independent from the main application's backend. Do not import WorkBot app modules, call WorkBot APIs, or share runtime configuration with the root project.
