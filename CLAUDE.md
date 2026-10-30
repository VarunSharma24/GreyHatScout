<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Grey Hat Scout — Claude Code Instructions

## 1. Project Identity

You are working on **Grey Hat Scout**, a security-analysis platform built with Next.js.

Developer/personal brand:

**GreyHatZ**

### Naming

Use:

- **Grey Hat Scout** — product/project name
- **GreyHatZ** — developer/personal brand

Those names may only be used when discussing historical project context.

---

# 2. Project Status

Grey Hat Scout is in **final release/freeze mode**.

The project is no longer in an exploratory development phase.

The primary objective is:

```text
Stability
Security
Correctness
Performance
Deployability
Maintainability
```

The default development workflow is:

```
Test
  ↓
Identify root cause
  ↓
Make smallest safe fix
  ↓
Retest
  ↓
Freeze
```

**Important**

Do not treat existing working code as something that needs to be redesigned.

If the current implementation satisfies the requirement:

Leave it alone.

3. Current Technology Stack

The current application uses:

```
Next.js 16.3.6
React 19.2.8
JavaScript / JSX
Tailwind CSS 4
Prisma 7.10.0
PostgreSQL / Neon
@prisma/adapter-pg
NextAuth 5 beta
Groq SDK
Zod
bcryptjs
React Markdown
remark-gfm
Vercel
```

Treat this stack as stable.

Do not migrate or replace these technologies without explicit user approval.

4. Next.js Version Rules

This project uses a current Next.js version with breaking changes compared with older Next.js releases.

Before implementing unfamiliar Next.js behavior, inspect the installed documentation:

```
node_modules/next/dist/docs/
```

Do not blindly rely on:

-

old tutorials
outdated Stack Overflow answers
older Next.js conventions
remembered APIs *

Follow the installed Next.js version.

The generated Next.js instructions at the top of this file must remain intact.

5. Architecture Rules

Preserve the current Next.js architecture.

Do not introduce another application framework or server layer during normal development.

Do not introduce: *
Express
Docker
another ORM
another authentication framework
another database system
another AI provider *
unless explicitly requested.

The current deployment target is Vercel.

The existing Next.js application already contains the required frontend and backend/API architecture.

6. No Feature Creep

Do not add functionality that was not requested.

Do not use a bug fix as an excuse to add: *
dashboards
analytics
settings
integrations
new AI features
new security products
new authentication flows
new deployment systems
new abstractions *
If a task can be solved with a small local change, do that.

7. Existing Application Routes

Important application routes include:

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

Do not create duplicate routes when an existing route already provides the required functionality.

Before adding a route, inspect the existing routing structure.

8. Existing API Routes

Important API areas include:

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

/api/settings/preferences
/api/settings/account
/api/settings/password
/api/settings/account/delete
```

Treat existing API response structures as stable.

Do not create parallel APIs for functionality that already exists.

9. Existing Reusable Components

Prefer existing components.

Important components include:

```
component/layout/Sidebar
component/layout/Topbar
component/Background
component/brand/GreyHatZLogo
```

Reuse these instead of duplicating their functionality.

Before creating a new component, search the project for an existing implementation.

10. UI / Design System

Grey Hat Scout has an established dark security-dashboard visual language.

Preserve: *
dark/black backgrounds
purple primary accents
cyan secondary accents
glass-style surfaces
subtle borders
compact typography
uppercase security labels
responsive layouts
accessible interactions
existing navigation
existing loading states
existing error states *
Do not introduce a new design system without explicit approval.

Do not redesign a page merely because another design would look different.

11. Server / Client Component Boundaries

Preserve the existing Server Component / Client Component architecture.

Use:

```
"use client";
```

only when client-side functionality actually requires it.

Client Components should not contain: *
database credentials
server-only environment variables
Prisma server code
authentication secrets
private API keys *
Do not move server functionality into the browser merely to simplify implementation.

12. Authentication

Authentication is handled by NextAuth.

Protected pages and APIs must remain protected.

Never: *
bypass authentication
trust client-side authentication for authorization
trust a client-provided user ID
trust a client-provided owner ID
expose password hashes
expose authentication secrets
expose database credentials
weaken authorization checks *
Authentication and authorization are different:

Authentication
= Who is the user?

Authorization
= Is this user allowed to access this resource?

Both must be handled correctly.

13. Ownership / Authorization

User-owned resources must be authorized server-side.

Important examples include: *
Projects
Project files
Findings
Conversations
AI messages
Reports *
Never assume that possession of an ID grants access.

For example:

```
projectId
findingId
fileId
conversationId
```

must not be trusted merely because they came from the authenticated browser.

The server must verify ownership or permitted access.

14. API Security

When modifying an API, preserve existing security behavior.

APIs should continue to use appropriate: *
authentication
authorization
input validation
request-size limits
ownership checks
error handling
security headers
cache/no-store behavior
safe logging
response validation *
Do not remove validation simply because the current frontend sends valid input.

The API must remain defensive against direct requests.

15. Input Validation

Treat all client input as untrusted.

Validate: *
request bodies
query parameters
route parameters
IDs
filenames
uploaded files
source code
AI responses *
Respect existing length and size limits.

Do not silently increase limits to make a single edge case work.

16. AI / Source-Code Analysis

Grey Hat Scout analyzes source code using AI.

Source code submitted to the application must be treated as untrusted input.

Preserve existing protections including: *
source-size limits
upload-size limits
file-count limits
total upload limits
filename normalization
language detection
AI prompt defenses
JSON extraction
JSON validation
finding normalization
database transaction behavior *
Never assume AI output is automatically safe or correctly structured.

Validate and normalize AI-generated findings before storing or displaying them.

Do not weaken analysis protections.

17. Database

The database layer is Prisma.

The database is PostgreSQL hosted on Neon.

The application uses:

```
@prisma/adapter-pg
```

Do not replace the database layer without explicit approval.

18. Prisma Rules

Do not modify prisma/schema.prisma unless the requested functionality genuinely requires a schema change.

For schema changes, first inspect the current schema.

Then use:

```
npx prisma validate
```

and:

```
npx prisma migrate status
```

When a legitimate schema change is required, create a proper migration.

Never manually modify an already-applied migration.

Never create migrations for: *
CSS changes
UI changes
documentation
API-only changes that do not alter persistence *
Preserve existing: *
relations
indexes
ownership constraints
cascade behavior
unique constraints
existing data
API compatibility *

19. Prisma Client

Use the existing Prisma client implementation.

Do not instantiate multiple Prisma clients unnecessarily.

Be careful with: *
connection pooling
serverless execution
large queries
large source-code fields
AI conversation history
large finding datasets *
Do not load unnecessary large fields when a smaller query can satisfy the request.

20. Dependency Policy

The project is in release freeze.

Do not upgrade dependencies simply because a newer version exists.

Before adding or upgrading a dependency:
**
Determine whether it is actually necessary.
Check whether existing dependencies already solve the problem.
Check compatibility with Next.js 16.3.6.
Check compatibility with Prisma 7.10.0.
Check Vercel compatibility.
Keep the dependency change isolated.
**

Do not perform major dependency migrations during freeze.

Do not run:

```
npm audit fix --force
```

without explicit user approval.

A security audit warning does not automatically justify a breaking dependency upgrade.

21. Environment Variables

Never commit secrets.

Important server-only variables include:

---

DATABASE_URL
AUTH_SECRET
GROQ_API_KEY

---

Never expose these through client-side code.

Never place real credentials inside .env.example.

.env.example may contain:

```
VARIABLE_NAME=
```

or safe placeholders.

22. Git Safety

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

Preserve the Next.js-generated agent instructions.

Before committing important changes, inspect:

```
git status
git diff
```

Do not accidentally commit: *
credentials
debug files
generated build output
temporary test files
personal machine configuration *

23. Performance

Avoid unnecessary work.

Do not introduce unnecessary: *
API requests
database queries
polling
effects
client state
rerenders
data transformations
large responses *

Preserve existing:

-

AbortController usage
request cancellation
loading states
pagination/limits
memoization where useful
server-side data fetching patterns *

Be particularly careful with:

-

source code
uploaded files
AI prompts
AI responses
conversation history
finding evidence *

These can become large quickly.

24. Navigation

Use Next.js navigation for internal application navigation.

Prefer:

```
<Link href="/dashboard">
```

or:

```
router.push("/dashboard");
```

Avoid:

```
window.location.assign(...)
```

or:

```
window.location.href = ...
```

unless a full browser navigation is genuinely required.

Do not use page reloads as a workaround for application-state problems.

25. Loading / Empty / Error States

User-facing operations should appropriately handle: *
Loading
Success
Empty
Error *

Do not leave users with a blank screen.

Do not silently swallow failed requests.

Do not expose internal stack traces or implementation details.

Prefer safe messages such as:

Something went wrong. Please try again.

while retaining useful server-side diagnostics when appropriate.

26. Accessibility

Preserve accessibility when modifying UI.

Use: *
semantic HTML
proper labels
keyboard-accessible controls
real buttons for actions
meaningful links for navigation
appropriate ARIA attributes
visible focus states
accessible validation messages *
Do not replace a button with a clickable <div>.

Do not sacrifice accessibility for visual appearance.

27. Responsive Design

Existing pages must remain usable across:
**
Mobile
Tablet
Laptop
Desktop
**

Avoid unnecessary fixed widths.

When modifying layouts, consider: *
narrow screens
long text
large source files
long finding descriptions
horizontal overflow
navigation collapse
touch targets *
Do not break mobile layouts while optimizing desktop.

28. Logging

Logs should be safe and useful.

Never log:

---

passwords
password hashes
API keys
authentication tokens
database URLs
AUTH_SECRET
GROQ_API_KEY

---

Avoid logging full:
**
source-code files
AI prompts
AI responses
conversation histories
**
unless specifically required for debugging.

Remove temporary debugging such as:

```
console.log("test");
console.log(data);
console.log(password);
```

before release.

Preserve request IDs where the existing API uses them.

29. API Compatibility

Existing APIs should be treated as stable contracts.

When modifying an API:
**
preserve existing response fields
preserve status-code behavior
preserve frontend compatibility
preserve authorization
preserve validation
avoid unnecessary response changes
**

If a breaking API change is genuinely necessary:

Find every consumer.
Update the consumers together.
Validate the complete flow.
Document the change.

Never silently break an existing frontend.

30. File Uploads

Project files are persisted in the database.

When working with project files, preserve: *
authentication
project ownership
file-size limits
total-size limits
file-count limits
filename/path normalization
language handling
content validation
appropriate error responses *
Do not remove upload restrictions because a test file exceeds them.

31. Security Findings

Findings contain security-related information.

Preserve existing finding behavior including: *
severity
status
category
confidence
evidence
recommendation
fix workflow
verification state
project ownership *
Do not change finding semantics without checking all consumers.

32. Reports

Reports depend on findings and project ownership.

When modifying reports: *
preserve ownership checks
preserve severity calculations
preserve risk calculations
preserve existing report fields
preserve frontend compatibility
avoid changing report semantics without a requirement *
**
PDF/print changes should remain isolated from report-data behavior.
**

33. Conversations / Ask

The /ask system uses conversations and AI APIs.

When modifying it, preserve: *
conversation ownership
message history limits
project context behavior
authentication
AI behavior settings
request validation
safe response handling *
Do not expose another user's conversation.

Do not bypass conversation ownership because the conversation ID is known.

34. Settings

Settings are user-specific.

Preserve: *
user ownership
validation
persistence
optimistic update behavior
error handling
appearance settings
AI behavior settings
security settings *

Do not change settings semantics without checking the existing SettingsProvider and API behavior.

35. Debugging Workflow

When a bug is reported:

**Step 1 — Reproduce**

Confirm that the problem actually exists.

**Step 2 — Inspect**

Find the relevant component, API, utility, or database operation.

**Step 3 — Diagnose**

Identify the smallest root cause.

**Step 4 — Fix**

Make the smallest safe change.

**Step 5 — Lint**

Run:

```
npm run lint
```

**Step 6 — Build**

For production-impacting changes, run:

```
npm run build
```

**Step 7 — Verify**

Confirm the original behavior works.

**Step 8 — Stop**

Do not continue refactoring after the problem is solved.

36. Validation Commands

Normal application changes:

```
npm run lint
```

Production build:

```
npm run build
```

Production server testing when appropriate:

```
npm run start
```

Prisma validation:

```
npx prisma validate
```

Prisma migration status:

```
npx prisma migrate status
```

Use the smallest relevant validation command first.

37. Build Rules

A production build is a release checkpoint.

Before deployment:

```
npm run lint
npm run build
```

Do not ignore build errors.

Do not work around build errors by weakening configuration unless the root cause is understood.

If a build fails: *
Read the actual error.
Identify the affected route/module.
Fix the root cause.
Re-run the build. *

38. Documentation

Documentation must describe the actual state of Grey Hat Scout.

Never claim that an integration exists when it does not.

Never document imaginary: *
APIs
features
security systems
deployment infrastructure
AI capabilities *
If the implementation changes, update relevant documentation.

Keep documentation concise and useful.

39. Code Style

Prefer the existing code style of the file being modified.

Do not reformat entire files unnecessarily.

Do not rename variables merely for preference.

Do not convert JavaScript to TypeScript unless explicitly requested.

Do not introduce new formatting conventions into an existing file.

Keep diffs focused.

40. Minimal-Diff Principle

When fixing an existing file:

Change the smallest possible surface area.

Avoid turning:

1-line bug fix

into:

500-line refactor

A smaller diff is easier to: *
review
test
debug
revert
trust *

41. Do Not Guess

If a file, route, API, component, database field, or utility already exists:

Inspect it first.

Do not invent: *
filenames
route names
schema fields
environment variables
API response fields
component props
package names *
If repository evidence is available, use it.

42. Preserve Existing Behavior

Before changing code, understand what the current implementation does.

Unless explicitly requested, preserve: *
UI behavior
API behavior
authentication
authorization
database behavior
styling
loading states
error states
navigation
responsive behavior *
A "cleanup" that changes behavior is not a cleanup.

43. Security Claims

Do not add misleading security language.

Avoid unsupported claims such as: *
100% secure
unhackable
fully protected
military-grade security
zero vulnerabilities
completely safe *
Security should be represented by actual implemented behavior, not decorative UI text.

44. Release Freeze

The project is approaching deployment.

Do not introduce: *
speculative improvements
experimental dependencies
major refactors
new frameworks
unnecessary migrations
unrelated UI changes *
The goal is to get the existing product: *
Lint-clean
Build-clean
Deployable
Smoke-tested
Stable *

45. Final Rule

**If the code works:**

_Do not change it without a reason._

**If something is broken:**

_Fix the root cause._

**If the fix works:**

_Retest it._

**If validation passes:**

_Freeze it._

**The governing workflow is:**

_**Test → Fix → Retest → Freeze**_
