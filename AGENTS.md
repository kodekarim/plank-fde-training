<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Folder-level instructions

When working in these folders, follow the local `CLAUDE.md`. Each of those files stays under 10 lines.

- `content/policies/` — [`content/policies/CLAUDE.md`](content/policies/CLAUDE.md)
- `src/app/api/` — [`src/app/api/CLAUDE.md`](src/app/api/CLAUDE.md)

## Custom agents and skills

Skills live in `.claude/skills/<name>/SKILL.md`. Reviewer subagents live in `.claude/agents/`. The formatting hook is in `.claude/settings.json`.

### Skills

- `/component <Name>` — Creates `src/components/<kebab-name>.tsx` and a matching `*.test.tsx` beside it. Follows `site-header.tsx` and its test. Uses shadcn primitives where appropriate. Does not add barrel exports; this project imports components by path.
- `/api-route <name> [methods]` — Creates `src/app/api/<name>/types.ts`, `route.ts`, and `route.test.ts`. Uses Zod for request/response schemas. Returns 400 for invalid input, 404 for a missing resource, and 409 for a conflict.
- `/pre-deploy` — Runs `pnpm typecheck`, `pnpm test`, a `console.log` search under `src/`, and a check of `.env.example` names against `.env.local` and `process.env`. Prints a pass/fail table and a readiness verdict. `disable-model-invocation: true`, so it runs only when asked.
- `/pr-review [number]` — Diffs with `gh pr diff <number>`, or `git diff main...HEAD` when no number is given. Runs `bug-hunter`, `performance-reviewer`, and `security-reviewer` in parallel, then merges findings by severity, drops duplicates, names the reviewer, and ends with a verdict.

### Reviewer subagents

Each reviewer uses `Read`, `Grep`, `Glob`, and `Bash`, reports findings only, and does not edit files.

- `bug-hunter` — Logic errors, incorrect conditions, edge cases, null/undefined handling, unawaited promises, and race conditions.
- `performance-reviewer` — N+1 queries, sequential awaits, unnecessary re-renders, missing memoization, repeated render work, bundle size, and unnecessary Client Components.
- `security-reviewer` — Injection, missing authorization, exposed secrets, unsafe data handling, sensitive data exposure, prompt injection, and incorrect access control.

### Formatting hook

A `PostToolUse` hook matching `Edit|Write` runs Prettier on the edited file (`prettier --write --ignore-unknown`). It formats after the edit; it does not block the tool.
