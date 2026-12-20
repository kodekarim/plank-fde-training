---
name: component
description: Create a React component following existing project conventions.
---

Create a React component named $ARGUMENTS.

First validate the name. It must match ^[a-z0-9-]+$ (lowercase letters, digits, and hyphens only), because it becomes a kebab-case filename. If it does not match, stop and ask for a valid name. Do not create paths containing "/" or "..".

Requirements:

1. Use the existing project component patterns.
2. Use shadcn primitives where appropriate.
3. Create the component inside src/components/.
4. Use kebab-case for filenames.
5. Create a corresponding test file beside it.
6. Include a basic render test.
7. Follow AGENTS.md conventions.
8. Use site-header.tsx and its test as examples.
9. Do not create barrel exports because this
   project imports components by path.