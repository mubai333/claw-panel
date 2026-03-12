import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WebSocketServer } from "ws";

import { getOpenClawHealth, resolveOpenClawMode } from "./service";

type ServerController = {
  server: WebSocketServer;
  url: string;
};

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
  OPENCLAW_GATEWAY_URL: process.env.OPENCLAW_GATEWAY_URL,
  OPENCLAW_GATEWAY_TOKEN: process.env.OPENCLAW_GATEWAY_TOKEN,
  OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS:
    process.env.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS,
  OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS:
    process.env.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS,
};

async function createGatewayServer(
  setup: (server: WebSocketServer) => void,
): Promise<ServerController> {
  const server = new WebSocketServer({ port: 0 });
  await new Promise<void>((resolve) => {
    server.once("listening", () => resolve());
  });
  setup(server);
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("WebSocket test server did not expose a TCP port.");
  }
  return {
    server,
    url: `ws://127.0.0.1:${address.port}`,
  };
}

describe("openclaw service health", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
    delete process.env.OPENCLAW_GATEWAY_URL;
    delete process.env.OPENCLAW_GATEWAY_TOKEN;
    delete process.env.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS;
    delete process.env.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS;
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
    process.env.OPENCLAW_GATEWAY_URL = originalEnv.OPENCLAW_GATEWAY_URL;
    process.env.OPENCLAW_GATEWAY_TOKEN = originalEnv.OPENCLAW_GATEWAY_TOKEN;
    process.env.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS =
      originalEnv.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS;
    process.env.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS =
      originalEnv.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS;
  });

  it("reports mock mode as ready without gateway env", async () => {
    expect(resolveOpenClawMode()).toBe("mock");

    const result = await getOpenClawHealth();

    expect(result).toMatchObject({
      mode: "mock",
      ok: true,
      configured: true,
    });
  });

  it("waits for the connect challenge before probing gateway readiness", async () => {
    const gateway = await createGatewayServer((server) => {
      server.on("connection", (socket) => {
        setTimeout(() => {
          socket.send(
            JSON.stringify({
              type: "event",
              event: "connect.challenge",
              payload: { nonce: "nonce-123" },
            }),
          );
        }, 300);

        socket.on("message", (raw) => {
          const frame = JSON.parse(String(raw)) as {
            id: string;
            method: string;
            params?: {
              client?: { id?: string; mode?: string };
            };
          };

          if (frame.method === "connect") {
            expect(frame.params?.client?.id).toBe("gateway-client");
            expect(frame.params?.client?.mode).toBe("backend");
            socket.send(
              JSON.stringify({
                type: "res",
                id: frame.id,
                ok: true,
                payload: {
                  type: "hello-ok",
                  protocol: 3,
                  features: {
                    methods: [
                      "health",
                      "status",
                      "agents.list",
                      "config.get",
                      "config.set",
                      "agent.identity.get",
                      "agents.files.list",
                      "agents.files.get",
                      "agents.files.set",
                    ],
                  },
                },
              }),
            );
            return;
          }

          if (frame.method === "health") {
            socket.send(
              JSON.stringify({
                type: "res",
                id: frame.id,
                ok: true,
                payload: { ok: true },
              }),
            );
            return;
          }

          if (frame.method === "status") {
            socket.send(
              JSON.stringify({
                type: "res",
                id: frame.id,
                ok: true,
                payload: { state: "ready" },
              }),
            );
          }
        });
      });
    });

    process.env.OPENCLAW_DATA_MODE = "gateway";
    process.env.OPENCLAW_GATEWAY_URL = gateway.url;
    process.env.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS = "1000";
    process.env.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS = "1000";

    try {
      const result = await getOpenClawHealth();

      expect(result.mode).toBe("gateway");
      expect(result.ok).toBe(true);
      expect(result.configured).toBe(true);
      expect(result.capabilities).toMatchObject({
        health: true,
        status: true,
        agents: true,
        config: true,
        identity: true,
        files: true,
      });
    } finally {
      await new Promise<void>((resolve, reject) => {
        gateway.server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }
  });

  it("surfaces a challenge timeout when the gateway never starts the handshake", async () => {
    const gateway = await createGatewayServer((_server) => {});

    process.env.OPENCLAW_DATA_MODE = "gateway";
    process.env.OPENCLAW_GATEWAY_URL = gateway.url;
    process.env.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS = "100";
    process.env.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS = "200";

    try {
      const result = await getOpenClawHealth();

      expect(result.mode).toBe("gateway");
      expect(result.ok).toBe(false);
      expect(result.configured).toBe(true);
      expect(result.message).toContain("connect challenge timeout");
    } finally {
      await new Promise<void>((resolve, reject) => {
        gateway.server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }
  });
});
