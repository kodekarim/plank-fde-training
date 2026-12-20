---
name: pr-review
description: Review a pull request using three independent specialist agents.
---

Review the requested pull request.

If a PR number is provided, first check that it is digits only (^[0-9]+$). If it is not, stop and ask for a valid PR number. Then get the diff using:

gh pr diff <number>

Otherwise use:

git diff main...HEAD

Delegate the review to all three agents:

1. bug-hunter
2. performance-reviewer
3. security-reviewer

Ask each agent to independently inspect the diff. The reviewers have no Bash access, so do not ask them to run git or gh. Put the full diff text from the command above into each agent's prompt, and tell it to inspect that diff, reading the surrounding files with Read, Grep, and Glob when it needs context.

Run the three reviews in parallel.

Merge their findings into one report.

Requirements:

- Group findings by severity.
- Remove duplicate findings.
- Identify which reviewer found each issue.
- Include file and line references.
- Do not invent findings.
- End with an overall review verdict.
