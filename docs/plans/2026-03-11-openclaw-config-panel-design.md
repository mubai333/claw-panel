# OpenClaw Panel Design

**Date:** 2026-03-11

**Status:** Approved

## Goal

Build a standalone Web app for OpenClaw that focuses on configuration, not runtime operations. The panel should make it easy to:

- configure built-in model providers
- manage the shared model pool
- manage global default model settings
- assign models to individual agents

The panel is intended for a single user, deployed on the same VPS or PC as OpenClaw, and accessed remotely from multiple devices.

## Product Positioning

This product is an OpenClaw configuration panel, not a full control console.

It explicitly does **not** aim to replace the full OpenClaw Control UI. It also does **not** aim to reproduce the runtime-heavy workflow of OpenClaw Studio.

### Included in v1

- single-user login
- provider setup for OpenClaw built-in providers
- model pool management
- global default model configuration
- per-agent model assignment
- basic connectivity checks against the local OpenClaw Gateway

### Excluded from v1

- chat UI
- runtime transcript viewing
- agent activity timelines
- approvals center
- SSE/event streaming
- logs/debug console
- skills/nodes/channels management
- full raw JSON config editing
- custom provider schema editing
- OAuth-heavy provider flows

## Deployment Model

The panel will be deployed on the same host as OpenClaw.

### Network topology

```text
Browser
  -> Tailscale HTTPS
Panel Web App
  -> ws://127.0.0.1:18789
OpenClaw Gateway
```

### Access model

- OpenClaw Gateway remains local-only on the host
- the panel is the only remotely accessible web surface
- remote access is provided through Tailscale
- no custom domain is required

## Architecture

The recommended architecture is a lightweight control-plane sidecar.

### Layers

1. `UI Layer`
   - Next.js App Router pages and form components
   - pure configuration workflows

2. `Panel API Layer`
   - Next.js Route Handlers
   - exposes panel-oriented APIs instead of raw OpenClaw RPC semantics

3. `Gateway Client Layer`
   - server-side WebSocket client
   - connects to the local OpenClaw Gateway
   - handles auth, request/response, timeout, reconnect

4. `Mapping Layer`
   - converts OpenClaw config into panel form state
   - converts form submissions back into valid OpenClaw config

### Key guardrails

- the browser must never connect directly to the OpenClaw Gateway
- the browser must never receive the OpenClaw Gateway token
- the panel should use normal HTTP APIs only in v1
- no SSE is required in v1
- no database is required in v1

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- `ws` for the server-side Gateway client
- secure cookie-based session auth

## Auth

This is a single-user app.

### Recommended auth model

- login page with one password
- password stored as a hash in server env/config
- successful login issues an `httpOnly`, `secure`, `sameSite=lax` session cookie
- middleware protects app pages and API routes

### Required secrets

- `PANEL_PASSWORD_HASH`
- `SESSION_SECRET`
- `OPENCLAW_GATEWAY_URL`
- `OPENCLAW_GATEWAY_TOKEN`

## Information Architecture

### `/login`

- single password login form

### `/providers`

Purpose: configure built-in model providers.

Each provider is shown as a card with a status:

- not configured
- configured
- incomplete
- coming soon

The page should display all OpenClaw built-in providers, but v1 only fully supports the provider types that fit the pure-form workflow.

#### v1 full support

- `openai`
- `anthropic`
- `google`
- `openrouter`
- `mistral`
- `huggingface`
- `moonshot`
- `zai`
- `venice`
- `qianfan`
- `nvidia`

#### v1 optional advanced support

- `ollama`
- `vllm`
- `vercel-ai-gateway`
- `cloudflare-ai-gateway`
- `bedrock`

#### v1 display-only / coming soon

- `openai-codex`
- `github-copilot`
- `google-antigravity`
- `google-gemini-cli`
- `qwen-portal`
- `opencode`
- `kilocode`
- `synthetic`
- `litellm`
- `minimax`
- `xiaomi`
- `glm`

#### Provider form fields

- enabled/configured state
- API key
- base URL
- provider-specific advanced fields when needed
- test connection
- save

The UI must avoid exposing raw `models.providers.*` terminology.

### `/models`

Purpose: define the shared pool of selectable models.

Users should:

- choose a configured provider
- browse or search official model names
- add or remove models from the shared pool
- optionally order candidate models for primary/fallback selection

The UI should use official model names wherever possible.

v1 should avoid alias management and raw model-id editing.

### `/defaults`

Purpose: configure global default model behavior.

v1 fields:

- default primary model
- default fallback models
- optional small set of global capability defaults if needed later

All model choices must come from the shared model pool.

### `/agents`

Purpose: list agents and edit per-agent model assignment.

List page:

- agent name
- effective model
- whether the agent inherits defaults or has overrides

Detail page:

- use global defaults toggle
- primary model selector
- fallback model selector
- save
- reset to default

The detail page must show both:

- configured value
- effective value

This is necessary so the user can clearly understand inheritance.

## Config Mapping

The panel is form-first, but it writes to native OpenClaw config structures.

### Providers

Primary config target:

- `models.providers.<providerId>`

Supported v1 mapped fields:

- `apiKey`
- `baseUrl`
- provider-specific advanced fields where required

### Models

Primary config targets:

- `agents.defaults.models`
- where necessary, `models.providers.<providerId>.models`

This internal distinction should be invisible to the user.

The user interaction is simply selecting which official models are available in the panel-managed model pool.

### Defaults

Primary config targets:

- `agents.defaults.model.primary`
- `agents.defaults.model.fallbacks`

### Agents

Primary config target:

- `agents.list[].model`

If an agent uses global defaults, the panel should remove the agent-level `model` override instead of inventing a separate inherit flag.

## Save Strategy

All writes should use the same high-level pattern:

1. read current config from Gateway
2. map config into panel domain state
3. apply validated form changes
4. map back to native OpenClaw config
5. save via Gateway config write route

The frontend should never send raw JSON patches or raw config paths.

## UX Principles

- form-first, no JSON-first UX
- official provider and model names
- explicit inheritance visibility
- small, high-signal screens
- no attempt to expose every OpenClaw configuration option in v1

## Comparison With Existing Projects

### OpenClaw built-in UI

OpenClaw's built-in UI is a broad control surface covering chat, sessions, usage, cron, config, logs, debug, nodes, and agent tooling. It is too broad for this panel's scope.

### OpenClaw Studio

OpenClaw Studio has a cleaner product focus than the built-in UI, but it is still runtime-centric and materially more complex than needed for a form-first configuration panel.

This project intentionally narrows the scope to configuration-only workflows.

## Success Criteria

The v1 panel is successful if the user can:

- remotely open the panel through Tailscale
- configure supported model providers without touching JSON
- define a shared model pool
- set global default models
- assign different models to different agents
- complete all of the above without needing the full OpenClaw control UI
