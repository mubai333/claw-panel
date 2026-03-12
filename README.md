This project is an OpenClaw control panel prototype built with Next.js.

## Agents V1

The current implementation focuses on one slice only:

- agent list
- agent overview
- agent config
- agent files

Data access is intentionally routed through internal `/api/openclaw/*` endpoints so the UI can run in two modes:

- `mock` for local development on macOS
- `gateway` when deployed next to OpenClaw on the Ubuntu host

## Environment

Copy `.env.example` and choose a mode:

```bash
OPENCLAW_DATA_MODE=mock
```

When you deploy the panel on the same Ubuntu machine as OpenClaw, switch to:

```bash
OPENCLAW_DATA_MODE=gateway
OPENCLAW_GATEWAY_URL=ws://127.0.0.1:3000/ws
OPENCLAW_GATEWAY_TOKEN=your-token
OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS=2000
OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS=4000
```

## Getting Started

Install dependencies and start the dev server:

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000/agents](http://localhost:3000/agents).

To verify the real gateway wiring on Ubuntu before using the UI, call:

```bash
curl http://localhost:3000/api/openclaw/health
```

The response tells you whether the panel is in `mock` or `gateway` mode, whether the
gateway handshake completed, and whether the required RPC capabilities are available.

## Verification

```bash
pnpm test
pnpm build
```

## Notes

- `mock` mode uses an in-memory store, so changes reset when the dev server restarts.
- `gateway` mode is prepared for the Ubuntu deployment target, but it has not been end-to-end verified from this macOS development machine.
