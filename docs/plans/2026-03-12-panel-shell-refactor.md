# Panel Shell Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refactor the panel layout so primary navigation, section navigation, and agent detail tabs are separated into explicit shells.

**Architecture:** Introduce a global app shell that owns product-level navigation and status, then attach per-domain section shells under it. Add a dedicated agent detail shell so `Overview / Config / Files` become tertiary navigation instead of ad hoc links.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, Vitest

---

### Task 1: Define the navigation model

**Files:**
- Create: `src/lib/panel/navigation.ts`
- Test: `src/lib/panel/navigation.test.ts`

**Step 1: Write the failing test**

- verify primary navigation exposes the product-level domains
- verify agents section items are distinct from agent detail tabs
- verify unimplemented work areas are marked as planned rather than linked blindly

**Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/panel/navigation.test.ts`
Expected: FAIL because the navigation model does not exist yet

**Step 3: Write minimal implementation**

- define shared nav data for primary nav, agents section nav, models section nav, and agent detail tabs

**Step 4: Run test to verify it passes**

Run: `pnpm test src/lib/panel/navigation.test.ts`
Expected: PASS

### Task 2: Split global shell from Agents shell

**Files:**
- Create: `src/components/panel/app-shell.tsx`
- Create: `src/components/panel/panel-mode-badge.tsx`
- Create: `src/components/agents/agents-section-sidebar.tsx`
- Modify: `src/components/panel/panel-primary-nav.tsx`
- Modify: `src/app/agents/layout.tsx`
- Modify: `src/components/agents/agents-shell.tsx`

**Step 1: Add a failing verification target**

- rely on build verification once the new shell wiring is in place

**Step 2: Implement the minimal split**

- move product identity and primary nav into the global shell
- keep agent list and search inside the agents section sidebar only

**Step 3: Run verification**

Run: `pnpm build`
Expected: PASS with `Agents` still rendering under the shared shell

### Task 3: Add Models section shell and Agent detail tabs

**Files:**
- Create: `src/components/models/models-section-sidebar.tsx`
- Create: `src/components/agents/agent-detail-tabs.tsx`
- Create: `src/components/agents/agent-detail-shell.tsx`
- Create: `src/app/models/layout.tsx`
- Create: `src/app/agents/[id]/layout.tsx`
- Modify: `src/components/models/models-overview-view.tsx`

**Step 1: Implement the shell layer**

- render a dedicated models section sidebar
- add tertiary tabs for `/agents/[id]`, `/config`, and `/files`
- remove duplicated primary navigation from page-level views

**Step 2: Run verification**

Run: `pnpm test && pnpm build`
Expected: PASS
