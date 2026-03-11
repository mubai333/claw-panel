# OpenClaw Config Panel Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a standalone, single-user OpenClaw configuration panel for provider setup, model pool management, global defaults, and per-agent model assignment.

**Architecture:** Use a Next.js App Router application deployed on the same host as OpenClaw. The app server owns a local WebSocket connection to the OpenClaw Gateway and exposes panel-oriented HTTP APIs that map native OpenClaw config to form-first UI state.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, ws, cookie-based auth, pnpm

---

### Task 1: Scaffold the app and auth shell

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `components.json`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/login/page.tsx`
- Create: `src/app/page.tsx`
- Create: `src/middleware.ts`
- Create: `src/lib/auth/session.ts`
- Create: `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/logout/route.ts`
- Create: `.env.example`

**Step 1: Write the failing auth/session tests**

- Create tests for:
  - unauthenticated requests redirect to `/login`
  - successful login sets a session cookie
  - invalid password is rejected

**Step 2: Run test to verify it fails**

Run: `pnpm test`
Expected: FAIL because auth files and routes do not exist yet

**Step 3: Write minimal implementation**

- scaffold the Next.js app
- implement password-based login using `PANEL_PASSWORD_HASH`
- implement signed cookie sessions using `SESSION_SECRET`
- protect the app with middleware

**Step 4: Run test to verify it passes**

Run: `pnpm test`
Expected: PASS for auth/session tests

**Step 5: Commit**

```bash
git add .
git commit -m "feat: scaffold panel app and auth shell"
```

### Task 2: Build the server-side OpenClaw gateway client

**Files:**
- Create: `src/lib/openclaw/gateway-client.ts`
- Create: `src/lib/openclaw/types.ts`
- Create: `src/lib/openclaw/config-repository.ts`
- Create: `src/lib/openclaw/provider-catalog.ts`
- Create: `src/lib/openclaw/model-catalog.ts`
- Create: `src/app/api/health/route.ts`
- Test: `src/lib/openclaw/gateway-client.test.ts`
- Test: `src/lib/openclaw/config-repository.test.ts`

**Step 1: Write the failing gateway/config tests**

- test request/response handling over a mocked WebSocket
- test timeout behavior
- test reconnect-safe config reads
- test mapping native config into panel domain objects

**Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/openclaw/gateway-client.test.ts src/lib/openclaw/config-repository.test.ts`
Expected: FAIL because gateway client and repository do not exist yet

**Step 3: Write minimal implementation**

- create a server-owned WebSocket client using `OPENCLAW_GATEWAY_URL` and `OPENCLAW_GATEWAY_TOKEN`
- add `config.get` and config write support
- implement provider and model catalog mapping helpers
- expose a simple `/api/health` route

**Step 4: Run test to verify it passes**

Run: `pnpm test src/lib/openclaw/gateway-client.test.ts src/lib/openclaw/config-repository.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add .
git commit -m "feat: add server-side openclaw gateway client"
```

### Task 3: Implement Providers and Models APIs plus pages

**Files:**
- Create: `src/app/providers/page.tsx`
- Create: `src/app/models/page.tsx`
- Create: `src/app/api/providers/route.ts`
- Create: `src/app/api/providers/[providerId]/route.ts`
- Create: `src/app/api/models/route.ts`
- Create: `src/app/api/models/selection/route.ts`
- Create: `src/components/providers/provider-card.tsx`
- Create: `src/components/providers/provider-form.tsx`
- Create: `src/components/models/model-pool-table.tsx`
- Create: `src/components/layout/app-shell.tsx`
- Create: `src/components/nav/sidebar-nav.tsx`
- Test: `src/app/api/providers/route.test.ts`
- Test: `src/app/api/models/route.test.ts`

**Step 1: Write the failing API and UI tests**

- test listing built-in providers
- test saving provider settings
- test listing model pool entries
- test enabling/disabling pool models

**Step 2: Run test to verify it fails**

Run: `pnpm test src/app/api/providers/route.test.ts src/app/api/models/route.test.ts`
Expected: FAIL because routes and pages are missing

**Step 3: Write minimal implementation**

- render a shell with `Providers` and `Models` navigation
- expose provider list and save routes
- expose model pool list and selection routes
- build pure-form provider cards
- build a model pool selection table using official provider/model names

**Step 4: Run test to verify it passes**

Run: `pnpm test src/app/api/providers/route.test.ts src/app/api/models/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add .
git commit -m "feat: add providers and models management"
```

### Task 4: Implement Defaults and Agent model assignment

**Files:**
- Create: `src/app/defaults/page.tsx`
- Create: `src/app/agents/page.tsx`
- Create: `src/app/agents/[id]/page.tsx`
- Create: `src/app/api/defaults/route.ts`
- Create: `src/app/api/agents/route.ts`
- Create: `src/app/api/agents/[id]/route.ts`
- Create: `src/components/defaults/defaults-form.tsx`
- Create: `src/components/agents/agent-list.tsx`
- Create: `src/components/agents/agent-form.tsx`
- Test: `src/app/api/defaults/route.test.ts`
- Test: `src/app/api/agents/[id]/route.test.ts`

**Step 1: Write the failing defaults/agents tests**

- test saving global default primary and fallback models
- test listing agents with effective model information
- test saving an agent override
- test removing an agent override to restore inheritance

**Step 2: Run test to verify it fails**

Run: `pnpm test src/app/api/defaults/route.test.ts src/app/api/agents/[id]/route.test.ts`
Expected: FAIL because defaults and agent routes do not exist yet

**Step 3: Write minimal implementation**

- build defaults page from the shared model pool
- build agent list page
- build single-agent edit page
- implement inheritance-aware save behavior
- show configured vs effective model values

**Step 4: Run test to verify it passes**

Run: `pnpm test src/app/api/defaults/route.test.ts src/app/api/agents/[id]/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add .
git commit -m "feat: add defaults and per-agent model assignment"
```

### Task 5: Add polish, validation, and deployment support

**Files:**
- Create: `Dockerfile`
- Create: `.gitignore`
- Create: `README.md`
- Create: `src/lib/validation/provider.ts`
- Create: `src/lib/validation/model.ts`
- Create: `src/lib/validation/agent.ts`
- Test: `src/lib/validation/provider.test.ts`
- Test: `src/lib/validation/model.test.ts`
- Test: `src/lib/validation/agent.test.ts`

**Step 1: Write the failing validation tests**

- test invalid provider payloads
- test invalid model selections
- test invalid agent model override payloads

**Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/validation/provider.test.ts src/lib/validation/model.test.ts src/lib/validation/agent.test.ts`
Expected: FAIL because validation modules do not exist yet

**Step 3: Write minimal implementation**

- add request payload validation
- add user-facing error messages
- add Docker deployment support
- document local run, Tailscale deployment, and required env vars

**Step 4: Run test to verify it passes**

Run: `pnpm test`
Expected: PASS

**Step 5: Commit**

```bash
git add .
git commit -m "feat: finalize validation and deployment docs"
```

## Verification Checklist

Run these before calling the work complete:

```bash
pnpm install
pnpm test
pnpm lint
pnpm build
```

Expected:

- tests pass
- lint passes
- production build succeeds

## Notes

- Keep the UI form-first; do not add raw JSON editing in v1
- Keep the OpenClaw Gateway token server-side only
- Keep the app focused on config workflows, not runtime operations
- Show all built-in providers in the catalog, but only fully enable the v1-supported set
- Prefer official provider/model names over aliases in the UI
