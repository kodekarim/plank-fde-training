---
title: "Incident Response"
slug: "incident-response"
summary: "How production incidents are declared, managed, and reviewed after they are resolved."
owningTeam: "Platform Engineering"
effectiveDate: "2026-02-02"
lastReviewed: "2026-11-20"
---

## Declaring an incident

Declare an incident when customers are affected, data may be exposed, or a critical service is unavailable. Anyone may declare an incident. When in doubt, declare it.

## Roles

- **Incident lead:** coordinates the response and makes decisions about rollback.
- **Communications owner:** posts status updates to internal and external channels.
- **Scribe:** records the timeline of events and actions.

## Response

- Post the first status update within 30 minutes of declaration.
- Update the status at least every hour until the incident is resolved.

## After the incident

Write a blameless post-incident review within five business days. Each review lists the timeline, root cause, and follow-up actions with owners.
