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

export type AgentModelUsage = {
  id: string;
  name: string;
  effectiveModel: string | null;
  source: "override" | "default" | "none";
};

export type ModelPoolEntry = {
  id: string;
  label: string;
  providerId: string;
  source: "configured" | "inferred";
  isDefaultPrimary: boolean;
  isDefaultFallback: boolean;
  usedByAgents: string[];
};

export type ModelProviderSummary = {
  id: string;
  modelCount: number;
};

export type OpenClawProviderSummary = {
  id: string;
  name: string;
  supportLevel: "full" | "advanced" | "planned";
  status: "configured" | "incomplete" | "not_configured" | "coming_soon";
  apiKeyConfigured: boolean;
  baseUrl: string | null;
  defaultBaseUrl: string | null;
};

export type ModelsOverview = {
  defaults: {
    primary: string | null;
    fallbacks: string[];
  };
  pool: ModelPoolEntry[];
  providers: ModelProviderSummary[];
  agents: AgentModelUsage[];
};

export type ModelPoolCandidate = {
  id: string;
  label: string;
  selected: boolean;
};

export type ModelPoolProviderWorkspace = {
  id: string;
  name: string;
  configured: boolean;
  candidates: ModelPoolCandidate[];
};

export type ModelPoolWorkspace = {
  providers: ModelPoolProviderWorkspace[];
  selectedCount: number;
};

export type DefaultPolicyOption = {
  id: string;
  label: string;
  providerId: string;
  selectedAsPrimary: boolean;
  selectedAsFallback: boolean;
};

export type DefaultPolicyWorkspace = {
  primary: string | null;
  fallbacks: string[];
  options: DefaultPolicyOption[];
};

export type AgentAssignmentRow = {
  id: string;
  name: string;
  configuredModel: string | null;
  effectiveModel: string | null;
  usesDefault: boolean;
};

export type AssignmentWorkspace = {
  options: DefaultPolicyOption[];
  agents: AgentAssignmentRow[];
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
