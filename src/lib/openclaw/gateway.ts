import { randomUUID } from "node:crypto";

import WebSocket from "ws";

import {
  getAgentConfigSummary,
  type OpenClawConfig,
  patchAgentConfig,
  pickAgentPatch,
} from "./config";
import {
  getAssignmentWorkspace,
  getDefaultPolicyWorkspace,
  patchAgentModelAssignment,
  patchDefaultModelPolicy,
  patchModelPoolSelection,
} from "./models";
import { patchProviderConfig, pickProviderPatch } from "./providers";
import { getAgentRuntimeSummary } from "./runtime";
import type {
  AgentDetail,
  AgentFileDetail,
  AgentFileSummary,
  AgentIdentity,
  AgentListItem,
  ConfigSnapshot,
  OpenClawCapabilities,
  OpenClawHealth,
} from "./types";

type GatewayRequestFrame = {
  type: "req";
  id: string;
  method: string;
  params?: unknown;
};

type GatewayResponseFrame = {
  type: "res";
  id: string;
  ok: boolean;
  payload?: unknown;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
};

type GatewayEventFrame = {
  type: "event";
  event: string;
  payload?: unknown;
};

type GatewayHelloOk = {
  type: "hello-ok";
  protocol: number;
  server?: {
    version?: string;
    connId?: string;
  };
  features?: { methods?: string[]; events?: string[] };
  auth?: {
    deviceToken?: string;
    role?: string;
    scopes?: string[];
    issuedAtMs?: number;
  };
  policy?: {
    tickIntervalMs?: number;
  };
};

type GatewayAgentsListResult = {
  defaultId: string;
  agents: Array<{
    id: string;
    name?: string;
  }>;
};

type GatewayAgentFileSummary = {
  name: string;
  path: string;
  missing: boolean;
  size?: number;
  updatedAtMs?: number;
};

type GatewayConfigSnapshot = {
  hash: string;
  raw: string;
  config: OpenClawConfig;
  valid: boolean;
  issues: unknown[];
};

type GatewayAgentFileGetResult = {
  file: GatewayAgentFileSummary & {
    content?: string;
  };
};

type GatewayAgentFilesListResult = {
  files: GatewayAgentFileSummary[];
};

type GatewayAgentIdentityResult = AgentIdentity;

type GatewayEnv = {
  url: string | null;
  token: string | null;
  connectTimeoutMs: number;
  readinessTimeoutMs: number;
};

type GatewaySession = {
  hello: GatewayHelloOk;
  request<T>(method: string, params?: unknown): Promise<T>;
  close(): void;
};

const DEFAULT_CONNECT_TIMEOUT_MS = 2_000;
const DEFAULT_READINESS_TIMEOUT_MS = 4_000;

function emptyCapabilities(): OpenClawCapabilities {
  return {
    health: false,
    status: false,
    agents: false,
    config: false,
    identity: false,
    files: false,
  };
}

function clampTimeout(rawValue: string | undefined, fallback: number) {
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(100, Math.min(30_000, Math.floor(parsed)));
}

function readGatewayEnv(): GatewayEnv {
  return {
    url: process.env.OPENCLAW_GATEWAY_URL?.trim() || null,
    token: process.env.OPENCLAW_GATEWAY_TOKEN?.trim() || null,
    connectTimeoutMs: clampTimeout(
      process.env.OPENCLAW_GATEWAY_CONNECT_TIMEOUT_MS,
      DEFAULT_CONNECT_TIMEOUT_MS,
    ),
    readinessTimeoutMs: clampTimeout(
      process.env.OPENCLAW_GATEWAY_READINESS_TIMEOUT_MS,
      DEFAULT_READINESS_TIMEOUT_MS,
    ),
  };
}

function requireGatewayUrl(env: GatewayEnv) {
  if (!env.url) {
    throw new Error("OPENCLAW_GATEWAY_URL is required in gateway mode.");
  }
  return env.url;
}

function createGatewayHealthBase(
  env: GatewayEnv,
  input?: Partial<Omit<OpenClawHealth, "mode" | "url" | "tokenConfigured">>,
): OpenClawHealth {
  return {
    mode: "gateway",
    ok: input?.ok ?? false,
    configured: input?.configured ?? Boolean(env.url),
    url: env.url,
    tokenConfigured: Boolean(env.token),
    message: input?.message ?? "Gateway is not ready.",
    capabilities: input?.capabilities ?? emptyCapabilities(),
    gateway: input?.gateway ?? null,
    diagnostics: input?.diagnostics ?? {
      health: null,
      status: null,
    },
  };
}

function resolveGatewayCapabilities(
  hello: GatewayHelloOk | null | undefined,
): OpenClawCapabilities {
  const methods = new Set(hello?.features?.methods ?? []);
  return {
    health: methods.has("health"),
    status: methods.has("status"),
    agents: methods.has("agents.list"),
    config: methods.has("config.get") && methods.has("config.set"),
    identity: methods.has("agent.identity.get"),
    files:
      methods.has("agents.files.list") &&
      methods.has("agents.files.get") &&
      methods.has("agents.files.set"),
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  return await new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`gateway readiness timeout after ${timeoutMs}ms`));
    }, timeoutMs);

    void promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function createGatewaySession(
  env: GatewayEnv = readGatewayEnv(),
): Promise<GatewaySession> {
  const url = requireGatewayUrl(env);
  const ws = new WebSocket(url);
  const pending = new Map<
    string,
    {
      resolve: (value: unknown) => void;
      reject: (error: unknown) => void;
    }
  >();

  let closed = false;
  let connectSent = false;
  let handshakeResolved = false;
  let connectTimer: NodeJS.Timeout | null = null;

  const request = <T>(method: string, params?: unknown) =>
    new Promise<T>((resolve, reject) => {
      if (ws.readyState !== WebSocket.OPEN) {
        reject(new Error("Gateway connection is not open."));
        return;
      }

      const id = randomUUID();
      pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
      });

      const frame: GatewayRequestFrame = { type: "req", id, method, params };
      ws.send(JSON.stringify(frame));
    });

  const rejectAll = (error: Error) => {
    for (const entry of pending.values()) {
      entry.reject(error);
    }
    pending.clear();
  };

  const connected = new Promise<GatewayHelloOk>((resolve, reject) => {
    const settleReject = (error: Error) => {
      if (handshakeResolved) {
        return;
      }
      handshakeResolved = true;
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      reject(error);
    };

    const settleResolve = (hello: GatewayHelloOk) => {
      if (handshakeResolved) {
        return;
      }
      handshakeResolved = true;
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      resolve(hello);
    };

    const sendConnect = (nonce: string) => {
      if (connectSent) {
        return;
      }
      if (!nonce.trim()) {
        const error = new Error("gateway connect challenge missing nonce");
        settleReject(error);
        ws.close(1008, error.message);
        return;
      }

      connectSent = true;
      void request<GatewayHelloOk>("connect", {
        minProtocol: 3,
        maxProtocol: 3,
        client: {
          id: "gateway-client",
          version: "openclaw-panel",
          platform: "node",
          mode: "backend",
          instanceId: "openclaw-panel",
        },
        role: "operator",
        scopes: ["operator.admin", "operator.approvals", "operator.pairing"],
        auth: env.token ? { token: env.token } : undefined,
        caps: [],
        userAgent: "openclaw-panel-server",
        locale: "en-US",
      })
        .then((hello) => settleResolve(hello))
        .catch((error) => {
          const nextError =
            error instanceof Error
              ? error
              : new Error("Gateway connect request failed.");
          settleReject(nextError);
          ws.close(1008, "connect failed");
        });
    };

    ws.on("open", () => {
      connectTimer = setTimeout(() => {
        const error = new Error("gateway connect challenge timeout");
        settleReject(error);
        ws.close(1008, error.message);
      }, env.connectTimeoutMs);
    });

    ws.on("message", (raw) => {
      let frame: GatewayResponseFrame | GatewayEventFrame;
      try {
        frame = JSON.parse(String(raw)) as
          | GatewayResponseFrame
          | GatewayEventFrame;
      } catch {
        return;
      }

      if (frame.type === "event" && frame.event === "connect.challenge") {
        const nonce =
          frame.payload &&
          typeof frame.payload === "object" &&
          "nonce" in frame.payload
            ? String((frame.payload as { nonce?: unknown }).nonce ?? "")
            : "";
        sendConnect(nonce);
        return;
      }

      if (frame.type !== "res") {
        return;
      }

      const current = pending.get(frame.id);
      if (!current) {
        return;
      }
      pending.delete(frame.id);

      if (frame.ok) {
        current.resolve(frame.payload);
        return;
      }

      current.reject(
        new Error(frame.error?.message ?? "Gateway request failed."),
      );
    });

    ws.on("error", (error) => {
      const nextError =
        error instanceof Error
          ? error
          : new Error("Gateway connection failed.");
      if (!handshakeResolved) {
        settleReject(nextError);
      }
    });

    ws.on("close", (code, reasonBuffer) => {
      closed = true;
      const reason = String(reasonBuffer ?? "");
      const error = new Error(
        reason
          ? `Gateway connection closed (${code}): ${reason}`
          : `Gateway connection closed (${code}).`,
      );
      rejectAll(error);
      if (!handshakeResolved) {
        settleReject(error);
      }
    });
  });

  const hello = await connected;

  return {
    hello,
    async request<T>(method: string, params?: unknown) {
      if (closed) {
        throw new Error("Gateway connection is closed.");
      }
      return await request<T>(method, params);
    },
    close() {
      if (!closed) {
        ws.close();
      }
      closed = true;
    },
  };
}

async function withGatewaySession<T>(
  run: (session: GatewaySession) => Promise<T>,
  env: GatewayEnv = readGatewayEnv(),
) {
  return await withTimeout(
    (async () => {
      const session = await createGatewaySession(env);
      try {
        return await run(session);
      } finally {
        session.close();
      }
    })(),
    env.readinessTimeoutMs,
  );
}

export async function getGatewayHealth(): Promise<OpenClawHealth> {
  const env = readGatewayEnv();
  if (!env.url) {
    return createGatewayHealthBase(env, {
      ok: false,
      configured: false,
      message: "OPENCLAW_GATEWAY_URL is required in gateway mode.",
    });
  }

  try {
    return await withGatewaySession(async (session) => {
      const capabilities = resolveGatewayCapabilities(session.hello);
      const [health, status] = await Promise.all([
        capabilities.health ? session.request("health") : Promise.resolve(null),
        capabilities.status ? session.request("status") : Promise.resolve(null),
      ]);

      return createGatewayHealthBase(env, {
        ok: true,
        configured: true,
        message: "Gateway is reachable.",
        capabilities,
        gateway: {
          protocol:
            typeof session.hello.protocol === "number"
              ? session.hello.protocol
              : null,
          serverVersion: session.hello.server?.version ?? null,
          connectionId: session.hello.server?.connId ?? null,
        },
        diagnostics: {
          health,
          status,
        },
      });
    }, env);
  } catch (error) {
    return createGatewayHealthBase(env, {
      ok: false,
      configured: true,
      message:
        error instanceof Error
          ? error.message
          : "Gateway readiness check failed.",
    });
  }
}

export async function listGatewayAgents(): Promise<AgentListItem[]> {
  return withGatewaySession(async (session) => {
    const list = await session.request<GatewayAgentsListResult>(
      "agents.list",
      {},
    );
    const snapshot = await session.request<GatewayConfigSnapshot>(
      "config.get",
      {},
    );

    return list.agents.map((agent) => {
      const config = getAgentConfigSummary(snapshot.config, agent.id);
      return {
        id: agent.id,
        name: config?.name ?? agent.name ?? agent.id,
        isDefault: list.defaultId === agent.id,
        workspace: config?.workspace ?? null,
        model: config?.model ?? null,
      };
    });
  });
}

export async function getGatewayConfigSnapshot(): Promise<ConfigSnapshot> {
  return withGatewaySession((session) =>
    session.request<GatewayConfigSnapshot>("config.get", {}),
  );
}

export async function getGatewayAgentIdentity(
  agentId: string,
): Promise<AgentIdentity | null> {
  return withGatewaySession((session) =>
    session.request<GatewayAgentIdentityResult | null>("agent.identity.get", {
      agentId,
    }),
  );
}

export async function getGatewayAgentDetail(
  agentId: string,
): Promise<AgentDetail> {
  return withGatewaySession(async (session) => {
    const canReadHealth = resolveGatewayCapabilities(session.hello).health;

    const [list, snapshot, identity, fileList, health] = await Promise.all([
      session.request<GatewayAgentsListResult>("agents.list", {}),
      session.request<GatewayConfigSnapshot>("config.get", {}),
      session.request<GatewayAgentIdentityResult | null>("agent.identity.get", {
        agentId,
      }),
      session.request<GatewayAgentFilesListResult>("agents.files.list", {
        agentId,
      }),
      canReadHealth ? session.request("health") : Promise.resolve(null),
    ]);

    const config = getAgentConfigSummary(snapshot.config, agentId);
    if (!config) {
      throw new Error(`Agent "${agentId}" was not found.`);
    }

    return {
      agent: {
        id: agentId,
        name: config.name ?? agentId,
        isDefault: list.defaultId === agentId,
        workspace: config.workspace,
        model: config.model,
      },
      identity,
      config,
      runtime: getAgentRuntimeSummary(
        health,
        agentId,
        list.defaultId === agentId,
      ),
      files: fileList.files,
    };
  });
}

export async function updateGatewayAgentConfig(
  agentId: string,
  input: Record<string, unknown>,
) {
  return withGatewaySession(async (session) => {
    const snapshot = await session.request<GatewayConfigSnapshot>(
      "config.get",
      {},
    );
    const nextConfig = patchAgentConfig(
      snapshot.config,
      agentId,
      pickAgentPatch(input),
    );

    await session.request("config.set", {
      raw: JSON.stringify(nextConfig, null, 2),
      baseHash: snapshot.hash,
    });

    return getGatewayAgentDetail(agentId);
  });
}

export async function updateGatewayProviderConfig(
  providerId: string,
  input: Record<string, unknown>,
) {
  return withGatewaySession(async (session) => {
    const snapshot = await session.request<GatewayConfigSnapshot>(
      "config.get",
      {},
    );
    const nextConfig = patchProviderConfig(
      snapshot.config,
      providerId,
      pickProviderPatch(input),
    );

    await session.request("config.set", {
      raw: JSON.stringify(nextConfig, null, 2),
      baseHash: snapshot.hash,
    });

    return nextConfig;
  });
}

export async function updateGatewayModelPoolSelection(input: {
  modelId: string;
  selected: boolean;
}) {
  return withGatewaySession(async (session) => {
    const snapshot = await session.request<GatewayConfigSnapshot>(
      "config.get",
      {},
    );
    const nextConfig = patchModelPoolSelection(snapshot.config, input);

    await session.request("config.set", {
      raw: JSON.stringify(nextConfig, null, 2),
      baseHash: snapshot.hash,
    });

    return nextConfig;
  });
}

export async function updateGatewayDefaultModelPolicy(input: {
  primary: string | null;
  fallbacks: string[];
}) {
  return withGatewaySession(async (session) => {
    const snapshot = await session.request<GatewayConfigSnapshot>(
      "config.get",
      {},
    );
    const nextConfig = patchDefaultModelPolicy(snapshot.config, input);

    await session.request("config.set", {
      raw: JSON.stringify(nextConfig, null, 2),
      baseHash: snapshot.hash,
    });

    return getDefaultPolicyWorkspace(nextConfig);
  });
}

export async function updateGatewayAgentModelAssignment(input: {
  agentId: string;
  model: string | null;
}) {
  return withGatewaySession(async (session) => {
    const snapshot = await session.request<GatewayConfigSnapshot>(
      "config.get",
      {},
    );
    const nextConfig = patchAgentModelAssignment(snapshot.config, input);

    await session.request("config.set", {
      raw: JSON.stringify(nextConfig, null, 2),
      baseHash: snapshot.hash,
    });

    return getAssignmentWorkspace(nextConfig);
  });
}

export async function listGatewayAgentFiles(
  agentId: string,
): Promise<AgentFileSummary[]> {
  return withGatewaySession(async (session) => {
    const result = await session.request<GatewayAgentFilesListResult>(
      "agents.files.list",
      {
        agentId,
      },
    );
    return result.files;
  });
}

export async function getGatewayAgentFile(
  agentId: string,
  fileName: string,
): Promise<AgentFileDetail> {
  return withGatewaySession(async (session) => {
    const result = await session.request<GatewayAgentFileGetResult>(
      "agents.files.get",
      {
        agentId,
        name: fileName,
      },
    );
    return {
      ...result.file,
      content: result.file.content ?? "",
    };
  });
}

export async function saveGatewayAgentFile(
  agentId: string,
  fileName: string,
  content: string,
): Promise<AgentFileDetail> {
  return withGatewaySession(async (session) => {
    const result = await session.request<GatewayAgentFileGetResult>(
      "agents.files.set",
      {
        agentId,
        name: fileName,
        content,
      },
    );

    return {
      ...result.file,
      content,
    };
  });
}
