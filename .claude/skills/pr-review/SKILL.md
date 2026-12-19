---
name: pr-review
description: Review a pull request using
three independent specialist agents.
---

Review the requested pull request.

If a PR number is provided, get the diff using:

gh pr diff <number>

Otherwise use:

git diff main...HEAD

Delegate the review to all three agents:

1. bug-hunter
2. performance-reviewer
3. security-reviewer

Ask each agent to independently inspect the diff.

Run the three reviews in parallel.

Merge their findings into one report.

Requirements:

- Group findings by severity.
- Remove duplicate findings.
- Identify which reviewer found each issue.
- Include file and line references.
- Do not invent findings.
- End with an overall review verdict.