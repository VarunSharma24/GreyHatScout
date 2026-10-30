<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Grey Hat Scout — Agent Instructions

## 1. Project Identity

Project: **Grey Hat Scout**

Brand: **GreyHatZ**

Grey Hat Scout is a security-analysis platform built for the HackIndia AI-First Startup Hackathon.

### Naming rules

Use:

- Grey Hat Scout — product/project
- GreyHatZ — personal/developer brand

They may only appear when discussing historical project context.

---

# 2. Current Technology Stack

The current application uses:

- Next.js 16.3.6
- React 19.2.8
- JavaScript / JSX
- Tailwind CSS 4
- Prisma 7.10.0
- PostgreSQL / Neon
- `@prisma/adapter-pg`
- NextAuth 5 beta
- Groq SDK
- Zod
- bcryptjs
- React Markdown
- remark-gfm
- Vercel

Do not replace or migrate these technologies without explicit approval.

---

# 3. Architecture Is Frozen

The application is in final release/freeze mode.

The default workflow is:

> **Test → Identify → Fix → Retest → Freeze**

Do not treat a working codebase as an invitation to refactor it.

### Before changing code

Ask:

1. Is the change actually required?
2. Is there already an existing implementation?
3. Can the problem be fixed locally?
4. Will the change alter existing behavior?
5. Can the change introduce a regression?

Prefer the smallest safe change.

### Do not:

- Add unrelated features
- Redesign working pages
- Rewrite working components
- Replace working APIs
- Introduce unnecessary abstractions
- Rename existing routes
- Rename database models
- Perform broad refactors
- Upgrade dependencies merely because newer versions exist
- Change architecture for stylistic preference

---

# 4. Framework Rules

This project uses modern Next.js.

Before using an unfamiliar Next.js API or convention, inspect:

```
node_modules/next/dist/docs/
```

Do not rely on outdated Next.js tutorials.

Respect the installed Next.js version.

Server/client boundaries

Preserve the existing Server Component / Client Component architecture.

Use:

```
"use client";
```

only when client-side behavior actually requires it.

Do not move server-only functionality into Client Components.

Never expose server secrets to browser code.

5. Existing Application Structure

Important routes:

```

/
 /login
 /register
 /dashboard
 /projects
 /projects/[id]
 /findings
 /analysis
 /reports
 /ask
 /settings
```

Important API areas:

```
/api/auth/[...nextauth]
/api/register
/api/projects
/api/projects/[id]
/api/projects/[id]/files
/api/projects/[id]/files/[fileId]
/api/findings
/api/analyze
/api/reports
/api/conversations
/api/conversations/[id]
/api/ai
/api/settings/*
```

Do not create duplicate routes when an existing route already provides the required functionality.

6. Reuse Existing Components

Prefer existing project components and utilities.

Important components include:

```
component/layout/Sidebar
component/layout/Topbar
component/Background
component/brand/GreyHatZLogo
```

Do not duplicate their functionality unless there is a documented reason.

Preserve existing component APIs where possible.

7. UI / Design System

Grey Hat Scout uses a dark security-dashboard aesthetic.

Preserve:

dark/black backgrounds
purple primary accent
cyan secondary accent
glass-style surfaces
compact uppercase labels
subtle borders
responsive layouts
accessible controls
existing navigation
existing loading states
existing error states

Do not introduce a different visual system unless explicitly requested.

Do not add decorative security claims that are not backed by real functionality.

8. Authentication

Authentication uses NextAuth.

Protected routes and APIs must remain protected.

Never:

bypass authentication
trust client-side authentication state for authorization
trust client-provided ownership
expose password hashes
expose authentication secrets
expose database credentials
weaken authorization to make a UI feature work

For resource APIs, authorization must be enforced server-side.

Examples:

project ownership
finding ownership
conversation ownership
project-file ownership

must be verified on the server.

9. API Security

When modifying an API, preserve:

```
authentication
authorization
input validation
request-size limits
ownership checks
safe error handling
security headers where already implemented
no-store behavior where appropriate
safe server-side logging
```

Never return internal stack traces or secrets to clients.

Never log:

```
passwords
password hashes
API keys
authentication tokens
database URLs
session secrets
sensitive source code unnecessarily
```

Do not remove validation simply because a frontend currently sends valid data.

The server must remain defensive.

10. AI / Analysis Security

Grey Hat Scout analyzes source code.

Treat source-code input as untrusted input.

Preserve existing:

```
upload limits
source-size limits
file-count limits
total-size limits
filename normalization
language detection
AI prompt defenses
JSON validation
finding normalization
```

Do not blindly trust AI-generated output.

AI output must be validated before being stored or rendered.

Do not weaken analysis limits just to support an unusual input.

11. Database Rules

Prisma is the database layer.

PostgreSQL is hosted on Neon.

Do not change the schema unless the requested functionality genuinely requires it.

For schema changes:

```
npx prisma validate
npx prisma migrate status
```

Create a migration only when necessary.

Never manually modify an already-applied migration.

Preserve:

```
relations
indexes
ownership constraints
cascade behavior
existing data
existing API compatibility
```

Do not create a migration for cosmetic frontend changes.

12. Prisma Client

Use the existing Prisma client implementation.

Do not create multiple Prisma clients unnecessarily.

Do not replace the existing PostgreSQL adapter without a concrete requirement.

Be careful with:

```
connection pooling
serverless execution
database query size
large result sets
source-code fields
AI message history
```

13. Dependency Policy

Do not upgrade dependencies during ordinary bug fixes.

The current stack has been tested for this project.

Before adding a dependency: *
Check whether the existing stack already solves the problem.
Confirm the package is actually necessary.
Check compatibility with Next.js 16.3.6.
Check compatibility with Prisma 7.10.0.
Consider deployment compatibility.
Keep the change isolated. *
Never run:

npm audit fix --force

without explicit approval.

Do not perform major framework migrations during finalization.

14. Environment Variables

Never commit secrets.

Never expose server-only variables to client code.

Sensitive variables include:

```
DATABASE_URL
AUTH_SECRET
GROQ_API_KEY
```

Local secret files must remain ignored.

.env.example may contain:

```
variable names
safe placeholders
documentation
```

It must never contain real credentials.

15. Git Safety

Never commit:

```
node_modules/
.next/
.env
.env.local
.env.*.local
```

Do not manually modify generated .next files.

Do not manually edit package-lock.json when npm can update it.

Keep generated Next.js agent instructions intact.

Review git diff before committing important changes.

16. Performance

Avoid unnecessary work.

Do not introduce:

```
unnecessary polling
repeated API requests
duplicate database queries
unnecessary client state
unnecessary effects
unnecessary rerenders
oversized API responses
```

Preserve existing:

```
AbortController usage
request cancellation
loading states
pagination/limits
memoization where it has a real purpose
```

Be particularly careful with source-code and AI payloads.

17. Error Handling

Every user-facing operation should have an appropriate:

```
loading state
success state where applicable
empty state where applicable
error state
```

Do not hide failures silently.

Do not expose internal implementation details to users.

Prefer useful generic messages such as:

Something went wrong. Please try again.

while logging safe diagnostic information server-side when appropriate.

18. Accessibility

Preserve or improve accessibility when modifying UI.

Use:

```
semantic HTML
labels for form controls
keyboard-accessible controls
appropriate buttons instead of clickable divs
meaningful aria-* attributes when needed
visible focus states
accessible error messages
```

Do not sacrifice accessibility for visual styling.

19. Responsive Design

Every existing page should continue working across: *
desktop
laptop
tablet
mobile *
Do not introduce fixed widths that break existing layouts.

When modifying a component, check both narrow and wide layouts.

20. Browser / Client Navigation

Prefer Next.js navigation APIs for application navigation.

Use:

```
router.push(...)

or:

<Link href="...">
```

when appropriate.

Avoid unnecessary:

```
window.location.assign(...)
window.location.href = ...
```

unless a full browser navigation is genuinely required.

21. Logging

Logs should be useful and safe.

Prefer request IDs where the existing API already uses them.

Never log secrets.

Avoid logging full source-code payloads or AI prompts unless explicitly required for debugging.

Do not leave temporary debugging logs in production code.

Remove:

```
console.log("test")
console.log(data)
console.log(password)
```

style debugging before finalization.

22. Changes to Existing APIs

Existing API response shapes should be considered stable.

When modifying an API: *
preserve existing fields
preserve status semantics
preserve frontend compatibility
avoid unnecessary response changes
update consumers only when required *

If a breaking API change is unavoidable, explicitly identify every affected consumer before making it.

23. Testing / Validation

For normal code changes:

```
npm run lint
```

For production verification:

```
npm run build
```

For Prisma changes:

```
npx prisma validate
npx prisma migrate status
```

For a production server when appropriate:

```
npm run start
```

Do not claim a change is complete while known lint/build errors remain.

24. Bug-Fixing Workflow

When something breaks:

**Step 1**

Reproduce the problem.

**Step 2**

Identify the smallest root cause.

**Step 3**

Change only the relevant code.

**Step 4**
Run:

```
npm run lint
```

**Step 5**

Run the relevant test/build.

**Step 6**

Verify the original behavior.

**Step 7**

Stop.

Do not use a localized bug as an excuse for unrelated refactoring.

25. Documentation

Keep documentation accurate.

Do not document features that do not exist.

Do not claim:

```
security protections that are not implemented
integrations that are not active
deployment systems that are not being used
AI capabilities that do not exist
```

When architecture changes, update relevant documentation.

26. Finalization Rule

Grey Hat Scout is being prepared for release.

The goal is: *
Stable
Secure
Tested
Deployable
Maintainable *
Not: *
Constantly refactored
Over-engineered
Feature-expanded *
If the code already works and the requested task does not require changing it:

Leave it alone.

**Final principle**

_**Test → Fix → Retest → Freeze.**_
