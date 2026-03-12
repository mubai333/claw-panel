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
} from "./gateway";
import {
  getMockAgentDetail,
  getMockAgentFile,
  getMockAgentIdentity,
  getMockConfigSnapshot,
  listMockAgentFiles,
  listMockAgents,
  saveMockAgentFile,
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
