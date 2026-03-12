import type { OpenClawConfig } from "./config";

export type AgentListItem = {
  id: string;
  name: string;
  isDefault: boolean;
  workspace: string | null;
  model: string | null;
};

export type AgentIdentity = {
  agentId: string;
  name: string;
  avatar: string;
  emoji?: string;
};

export type AgentFileSummary = {
  name: string;
  path: string;
  missing: boolean;
  size?: number;
  updatedAtMs?: number;
};

export type AgentFileDetail = AgentFileSummary & {
  content: string;
};

export type AgentRuntimeChannel = {
  channel: string;
  accountId: string;
  configured: boolean;
  running: boolean;
  botUsername: string | null;
};

export type AgentRuntimeSummary = {
  heartbeatEnabled: boolean | null;
  heartbeatEvery: string | null;
  sessionCount: number | null;
  lastActivityAtMs: number | null;
  linkedChannels: AgentRuntimeChannel[];
};

export type AgentDetail = {
  agent: AgentListItem;
  identity: AgentIdentity | null;
  config: {
    id: string;
    name: string | null;
    nameIsOverride: boolean;
    workspace: string | null;
    workspaceIsOverride: boolean;
    model: string | null;
    modelIsOverride: boolean;
    skills: string[] | null;
  };
  runtime: AgentRuntimeSummary;
  files: AgentFileSummary[];
};

export type ConfigSnapshot = {
  hash: string;
  raw: string;
  config: OpenClawConfig;
  valid: boolean;
  issues: unknown[];
};

export type OpenClawCapabilities = {
  health: boolean;
  status: boolean;
  agents: boolean;
  config: boolean;
  identity: boolean;
  files: boolean;
};

export type OpenClawHealth = {
  mode: "mock" | "gateway";
  ok: boolean;
  configured: boolean;
  url: string | null;
  tokenConfigured: boolean;
  message: string;
  capabilities: OpenClawCapabilities;
  gateway: {
    protocol: number | null;
    serverVersion: string | null;
    connectionId: string | null;
  } | null;
  diagnostics: {
    health: unknown;
    status: unknown;
  };
};
