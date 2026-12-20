---
name: pre-deploy
description: Run all required checks before deployment.
disable-model-invocation: true
---

Run these four checks:

1. pnpm typecheck

2. pnpm test

3. Search src/ for console.log statements.

4. Compare environment variables in
   .env.example against .env.local and
   process.env. Report missing variables.
   Compare variable names only. Never print,
   log, or quote secret values.

Return a pass/fail table.

End with a deployment readiness verdict.

Do not modify project files.