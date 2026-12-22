---
title: "Code Review and Change Management"
slug: "code-review-and-change-management"
summary: "Required review and testing steps before application code reaches production."
owningTeam: "Engineering"
effectiveDate: "2026-02-02"
lastReviewed: "2026-12-10"
---

## Pull requests

- Every change is merged through a pull request. Direct pushes to the main branch are not allowed.
- At least one reviewer who did not write the change must approve it.
- Pull requests must pass the required checks: typecheck, lint, tests, and build.

## Review expectations

- Reviewers check correctness, security, and the test coverage of the change.
- Authors respond to review comments or explain why they disagree.

## Production changes

- Changes that touch authentication, data storage, or billing need an additional review from the owning team.
- Do not ship changes on a Friday afternoon unless the release owner approves it.

## Rollback

Every release must have a documented rollback path. If a release causes an incident, roll back first and investigate second.
