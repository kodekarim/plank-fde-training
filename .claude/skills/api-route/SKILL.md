---
name: api-route
description: Create a Next.js API route
with Zod validation and tests.
---

Arguments: $ARGUMENTS

Create an API route under:

src/app/api/<name>/

Create these three files:

1. types.ts
   - Define request and response schemas.
   - Use Zod validation.
   - Infer TypeScript types.

2. route.ts
   - Support the requested HTTP methods.
   - Return 400 for invalid input.
   - Return 404 for missing resources.
   - Return 409 for conflicts.
   - Handle errors properly.

3. route.test.ts
   - Test each requested method.
   - Test invalid input.
   - Verify HTTP status codes.

Follow the existing project conventions.