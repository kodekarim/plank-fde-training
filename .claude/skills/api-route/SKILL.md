---
name: api-route
description: Create a Next.js API route with Zod validation and tests.
---

Arguments: $ARGUMENTS

First validate the route name. It must match ^[a-z0-9-]+$ (lowercase letters, digits, and hyphens only). If it does not match, stop and ask for a valid name. Do not create paths containing "/", "..", or other characters.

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