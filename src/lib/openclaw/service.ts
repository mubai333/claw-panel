import { pickAgentPatch } from "./config";
import {
  getGatewayAgentDetail,
  getGatewayAgentFile,
  getGatewayAgentIdentity,
  getGatewayConfigSnapshot,
  getGatewayHealth,
  listGatewayAgentFiles,
  listGatewayAgents,
  saveGatewayAgentFile,
  updateGatewayAgentConfig,
  updateGatewayAgentModelAssignment,
  updateGatewayDefaultModelPolicy,
  updateGatewayModelPoolSelection,
  updateGatewayProviderConfig,
} from "./gateway";
import {
  getAssignmentWorkspace,
  getDefaultPolicyWorkspace,
  getModelPoolWorkspace,
  getModelsOverview,
  patchAgentModelAssignment,
  patchDefaultModelPolicy,
  patchModelPoolSelection,
} from "./models";
import {
  getProviderSummary,
  getProvidersOverview,
  patchProviderConfig,
  pickProviderPatch,
} from "./providers";
import {
  getMockAgentDetail,
  getMockAgentFile,
  getMockAgentIdentity,
  getMockConfigSnapshot,
  listMockAgentFiles,
  listMockAgents,
  saveMockAgentFile,
  updateMockConfig,
  updateMockAgentConfig,
} from "./mock-store";
import type { OpenClawHealth } from "./types";

export function resolveOpenClawMode() {
  return process.env.OPENCLAW_DATA_MODE?.trim() === "gateway"
    ? "gateway"
    : "mock";
}

export async function getOpenClawHealth(): Promise<OpenClawHealth> {
  if (resolveOpenClawMode() !== "gateway") {
    return {
      mode: "mock",
      ok: true,
      configured: true,
      url: null,
      tokenConfigured: false,
      message: "Using mock OpenClaw data.",
      capabilities: {
        health: true,
        status: true,
        agents: true,
        config: true,
        identity: true,
        files: true,
      },
      gateway: null,
      diagnostics: {
        health: null,
        status: null,
      },
    };
  }

  return getGatewayHealth();
}

export async function listAgents() {
  return resolveOpenClawMode() === "gateway"
    ? listGatewayAgents()
    : listMockAgents();
}

export async function getAgentDetail(agentId: string) {
  return resolveOpenClawMode() === "gateway"
    ? getGatewayAgentDetail(agentId)
    : getMockAgentDetail(agentId);
}

export async function getAgentIdentity(agentId: string) {
  return resolveOpenClawMode() === "gateway"
    ? getGatewayAgentIdentity(agentId)
    : getMockAgentIdentity(agentId);
}

export async function getConfigSnapshot() {
  return resolveOpenClawMode() === "gateway"
    ? getGatewayConfigSnapshot()
    : getMockConfigSnapshot();
}

export async function getModelsOverviewData() {
  const snapshot = await getConfigSnapshot();
  return getModelsOverview(snapshot.config);
}

export async function getModelPoolWorkspaceData() {
  const snapshot = await getConfigSnapshot();
  return getModelPoolWorkspace(snapshot.config);
}

export async function getDefaultPolicyWorkspaceData() {
  const snapshot = await getConfigSnapshot();
  return getDefaultPolicyWorkspace(snapshot.config);
}

export async function getAssignmentWorkspaceData() {
  const snapshot = await getConfigSnapshot();
  return getAssignmentWorkspace(snapshot.config);
}

export async function getProvidersOverviewData() {
  const snapshot = await getConfigSnapshot();
  return getProvidersOverview(snapshot.config);
}

export async function updateProviderConfig(
  providerId: string,
  input: Record<string, unknown>,
) {
  if (resolveOpenClawMode() === "gateway") {
    const config = await updateGatewayProviderConfig(providerId, input);
    return getProviderSummary(config, providerId);
  }

  const snapshot = getMockConfigSnapshot();
  const nextConfig = patchProviderConfig(
    snapshot.config,
    providerId,
    pickProviderPatch(input),
  );
  updateMockConfig(nextConfig);
  return getProviderSummary(nextConfig, providerId);
}

export async function updateModelPoolSelection(input: {
  modelId: string;
  selected: boolean;
}) {
  if (resolveOpenClawMode() === "gateway") {
    const config = await updateGatewayModelPoolSelection(input);
    return getModelPoolWorkspace(config);
  }

  const snapshot = getMockConfigSnapshot();
  const nextConfig = patchModelPoolSelection(snapshot.config, input);
  updateMockConfig(nextConfig);
  return getModelPoolWorkspace(nextConfig);
}

export async function updateDefaultModelPolicy(input: {
  primary: string | null;
  fallbacks: string[];
}) {
  if (resolveOpenClawMode() === "gateway") {
    return updateGatewayDefaultModelPolicy(input);
  }

  const snapshot = getMockConfigSnapshot();
  const nextConfig = patchDefaultModelPolicy(snapshot.config, input);
  updateMockConfig(nextConfig);
  return getDefaultPolicyWorkspace(nextConfig);
}

export async function updateAgentModelAssignment(input: {
  agentId: string;
  model: string | null;
}) {
  if (resolveOpenClawMode() === "gateway") {
    return updateGatewayAgentModelAssignment(input);
  }

  const snapshot = getMockConfigSnapshot();
  const nextConfig = patchAgentModelAssignment(snapshot.config, input);
  updateMockConfig(nextConfig);
  return getAssignmentWorkspace(nextConfig);
}

export async function updateAgentConfig(
  agentId: string,
  input: Record<string, unknown>,
) {
  const patch = pickAgentPatch(input);
  return resolveOpenClawMode() === "gateway"
    ? updateGatewayAgentConfig(agentId, patch)
    : updateMockAgentConfig(agentId, patch);
}

export async function listAgentFiles(agentId: string) {
  return resolveOpenClawMode() === "gateway"
    ? listGatewayAgentFiles(agentId)
    : listMockAgentFiles(agentId);
}

export async function getAgentFile(agentId: string, fileName: string) {
  return resolveOpenClawMode() === "gateway"
    ? getGatewayAgentFile(agentId, fileName)
    : getMockAgentFile(agentId, fileName);
}

export async function saveAgentFile(
  agentId: string,
  fileName: string,
  content: string,
) {
  return resolveOpenClawMode() === "gateway"
    ? saveGatewayAgentFile(agentId, fileName, content)
    : saveMockAgentFile(agentId, fileName, content);
}
