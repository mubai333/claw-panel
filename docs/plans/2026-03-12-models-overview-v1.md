# Models Overview V1 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a minimal Models domain that exposes the shared model pool, default model policy, and current agent usage through a panel-friendly API and page.

**Architecture:** Reuse the existing OpenClaw config snapshot flow. Add a small mapping layer that converts native config into a read-only models overview, then expose it via a new `/api/openclaw/models` route and a `/models` page.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, Vitest

---

### Task 1: Add model overview mapping

**Files:**
- Create: `src/lib/openclaw/models.ts`
- Test: `src/lib/openclaw/models.test.ts`
- Modify: `src/lib/openclaw/config.ts`
- Modify: `src/lib/openclaw/types.ts`

**Step 1: Write the failing test**

- cover explicit shared pool entries from `agents.defaults.models`
- cover default primary and fallback extraction from `agents.defaults.model`
- cover fallback pool inference from agent/default model usage when pool is absent

**Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/openclaw/models.test.ts`
Expected: FAIL because the models mapper does not exist yet

**Step 3: Write minimal implementation**

- add config types for shared model pool/default model policy
- add a mapper that returns providers, pool entries, defaults, and agent usage

**Step 4: Run test to verify it passes**

Run: `pnpm test src/lib/openclaw/models.test.ts`
Expected: PASS

### Task 2: Expose a models API

**Files:**
- Create: `src/app/api/openclaw/models/route.ts`
- Test: `src/lib/openclaw/service.test.ts`
- Modify: `src/lib/openclaw/mock-store.ts`
- Modify: `src/lib/openclaw/service.ts`

**Step 1: Write the failing test**

- verify the service returns a models overview in mock mode
- verify the API route returns `mode` plus the mapped overview

**Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/openclaw/service.test.ts`
Expected: FAIL because the models overview service does not exist yet

**Step 3: Write minimal implementation**

- extend mock config with shared model pool and default fallback data
- expose a service helper and API route for the models overview

**Step 4: Run test to verify it passes**

Run: `pnpm test src/lib/openclaw/service.test.ts`
Expected: PASS

### Task 3: Build the Models page

**Files:**
- Create: `src/app/models/page.tsx`
- Create: `src/components/models/models-overview-view.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/components/agents/agents-sidebar.tsx`

**Step 1: Write the failing test**

- rely on the API contract and build output verification rather than component test scaffolding

**Step 2: Run targeted verification**

Run: `pnpm build`
Expected: FAIL if the route or page wiring is incomplete

**Step 3: Write minimal implementation**

- build a read-only models overview screen
- add primary nav links between `Agents` and `Models`

**Step 4: Run verification to confirm success**

Run: `pnpm test && pnpm build`
Expected: PASS
