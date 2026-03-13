import { createHash } from "node:crypto";

import {
  getAgentConfigSummary,
  type OpenClawConfig,
  patchAgentConfig,
} from "./config";
import type {
  AgentDetail,
  AgentFileDetail,
  AgentFileSummary,
  AgentIdentity,
  AgentListItem,
  ConfigSnapshot,
} from "./types";

type MockState = {
  defaultId: string;
  config: OpenClawConfig;
  identities: Record<string, AgentIdentity>;
  files: Record<string, AgentFileDetail[]>;
};

const initialState: MockState = {
  defaultId: "main",
  config: {
    models: {
      providers: {
        openai: {
          apiKey: "sk-openai-mock",
          baseUrl: "https://api.openai.com/v1",
        },
        anthropic: {
          baseUrl: "https://api.anthropic.com",
        },
      },
    },
    agents: {
      defaults: {
        workspace: "/srv/openclaw/agents/default",
        model: {
          primary: "openai/gpt-4.1-mini",
          fallbacks: ["anthropic/claude-sonnet-4-5"],
        },
        models: [
          "openai/gpt-4.1-mini",
          "openai/gpt-4.1",
          "anthropic/claude-sonnet-4-5",
        ],
      },
      list: [
        {
          id: "main",
          name: "Main Assistant",
          workspace: "/srv/openclaw/agents/main",
          model: "openai/gpt-4.1",
          skills: ["core", "ops"],
        },
        {
          id: "ops",
          name: "Ops Assistant",
          workspace: "/srv/openclaw/agents/ops",
          model: "anthropic/claude-sonnet-4-5",
          skills: ["ops", "monitoring"],
        },
      ],
    },
  },
  identities: {
    main: {
      agentId: "main",
      name: "Main Assistant",
      avatar: "",
      emoji: "C",
    },
    ops: {
      agentId: "ops",
      name: "Ops Assistant",
      avatar: "",
      emoji: "O",
    },
  },
  files: {
    main: [
      {
        name: "AGENTS.md",
        path: "/srv/openclaw/agents/main/AGENTS.md",
        missing: false,
        size: 128,
        updatedAtMs: Date.now() - 1000 * 60 * 12,
        content: "# Main Assistant\n\nYou help route day-to-day conversations.",
      },
      {
        name: "IDENTITY.md",
        path: "/srv/openclaw/agents/main/IDENTITY.md",
        missing: false,
        size: 96,
        updatedAtMs: Date.now() - 1000 * 60 * 8,
        content: "- Name: Main Assistant\n- Emoji: C",
      },
    ],
    ops: [
      {
        name: "AGENTS.md",
        path: "/srv/openclaw/agents/ops/AGENTS.md",
        missing: false,
        size: 140,
        updatedAtMs: Date.now() - 1000 * 60 * 18,
        content:
          "# Ops Assistant\n\nYou monitor incidents and summarize actions.",
      },
      {
        name: "IDENTITY.md",
        path: "/srv/openclaw/agents/ops/IDENTITY.md",
        missing: false,
        size: 104,
        updatedAtMs: Date.now() - 1000 * 60 * 6,
        content: "- Name: Ops Assistant\n- Emoji: O",
      },
      {
        name: "SKILLS.md",
        path: "/srv/openclaw/agents/ops/SKILLS.md",
        missing: true,
        updatedAtMs: undefined,
        content: "",
      },
    ],
  },
};

let state = JSON.parse(JSON.stringify(initialState)) as MockState;

function configHash(config: OpenClawConfig) {
  return createHash("sha256").update(JSON.stringify(config)).digest("hex");
}

function ensureAgentExists(agentId: string) {
  const summary = getAgentConfigSummary(state.config, agentId);
  if (!summary) {
    throw new Error(`Agent "${agentId}" was not found.`);
  }
  return summary;
}

export function listMockAgents(): AgentListItem[] {
  const list = state.config.agents?.list ?? [];
  return list
    .map((entry) => getAgentConfigSummary(state.config, entry.id))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .map((entry) => ({
      id: entry.id,
      name: entry.name ?? entry.id,
      isDefault: entry.id === state.defaultId,
      workspace: entry.workspace,
      model: entry.model,
    }));
}

export function getMockConfigSnapshot(): ConfigSnapshot {
  return {
    hash: configHash(state.config),
    raw: JSON.stringify(state.config, null, 2),
    config: JSON.parse(JSON.stringify(state.config)) as OpenClawConfig,
    valid: true,
    issues: [],
  };
}

export function updateMockConfig(nextConfig: OpenClawConfig) {
  state = {
    ...state,
    config: nextConfig,
  };

  return getMockConfigSnapshot();
}

export function getMockAgentIdentity(agentId: string): AgentIdentity | null {
  ensureAgentExists(agentId);
  return state.identities[agentId] ?? null;
}

export function getMockAgentDetail(agentId: string): AgentDetail {
  const agent = ensureAgentExists(agentId);

  return {
    agent: {
      id: agent.id,
      name: agent.name ?? agent.id,
      isDefault: agent.id === state.defaultId,
      workspace: agent.workspace,
      model: agent.model,
    },
    identity: state.identities[agentId] ?? null,
    config: agent,
    runtime: {
      heartbeatEnabled: agentId === "main",
      heartbeatEvery: agentId === "main" ? "30m" : null,
      sessionCount: agentId === "main" ? 4 : 2,
      lastActivityAtMs: Date.now() - 1000 * 60 * (agentId === "main" ? 15 : 45),
      linkedChannels: [
        {
          channel: "telegram",
          accountId: agentId === "main" ? "default" : agentId,
          configured: true,
          running: false,
          botUsername: `${agentId}-bot`,
        },
      ],
    },
    files: listMockAgentFiles(agentId),
  };
}

export function updateMockAgentConfig(
  agentId: string,
  patch: Record<string, unknown>,
) {
  ensureAgentExists(agentId);
  state = {
    ...state,
    config: patchAgentConfig(state.config, agentId, patch),
  };
  return getMockAgentDetail(agentId);
}

export function listMockAgentFiles(agentId: string): AgentFileSummary[] {
  ensureAgentExists(agentId);
  return (state.files[agentId] ?? []).map(({ content: _content, ...file }) => ({
    ...file,
  }));
}

export function getMockAgentFile(
  agentId: string,
  fileName: string,
): AgentFileDetail {
  ensureAgentExists(agentId);
  const file = (state.files[agentId] ?? []).find(
    (entry) => entry.name === fileName,
  );
  if (!file) {
    throw new Error(`File "${fileName}" was not found for agent "${agentId}".`);
  }
  return { ...file };
}

export function saveMockAgentFile(
  agentId: string,
  fileName: string,
  content: string,
) {
  ensureAgentExists(agentId);
  const nextFiles = [...(state.files[agentId] ?? [])];
  const index = nextFiles.findIndex((entry) => entry.name === fileName);
  const now = Date.now();

  if (index >= 0) {
    nextFiles[index] = {
      ...nextFiles[index],
      content,
      missing: false,
      size: content.length,
      updatedAtMs: now,
    };
  } else {
    nextFiles.push({
      name: fileName,
      path: `${ensureAgentExists(agentId).workspace ?? "/srv/openclaw/agents"}/${fileName}`,
      missing: false,
      size: content.length,
      updatedAtMs: now,
      content,
    });
  }

  state = {
    ...state,
    files: {
      ...state.files,
      [agentId]: nextFiles,
    },
  };

  return getMockAgentFile(agentId, fileName);
}
