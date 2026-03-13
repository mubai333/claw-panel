type AgentConfigEntry = {
  id: string;
  [key: string]: unknown;
};

type OpenClawModelPoolEntry =
  | string
  | {
      id?: unknown;
      model?: unknown;
      label?: unknown;
      name?: unknown;
      provider?: unknown;
      providerId?: unknown;
      [key: string]: unknown;
    };

export type OpenClawConfig = {
  agents?: {
    list?: AgentConfigEntry[];
    defaults?: {
      workspace?: string;
      model?: unknown;
      models?: OpenClawModelPoolEntry[];
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  models?: {
    providers?: Record<string, Record<string, unknown>>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

type AgentConfigPatch = Partial<Omit<AgentConfigEntry, "id">>;

export type AgentConfigSummary = {
  id: string;
  name: string | null;
  nameIsOverride: boolean;
  workspace: string | null;
  workspaceIsOverride: boolean;
  model: string | null;
  modelIsOverride: boolean;
  skills: string[] | null;
};

function cloneConfig<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function findAgentConfig(
  config: OpenClawConfig,
  agentId: string,
): AgentConfigEntry | null {
  const list = config.agents?.list;
  if (!Array.isArray(list)) {
    return null;
  }
  return (list.find((entry) => entry?.id === agentId) ??
    null) as AgentConfigEntry | null;
}

function normalizeModelValue(value: unknown): string | null {
  if (typeof value === "string") {
    return value.trim() || null;
  }
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const primary =
    typeof record.primary === "string"
      ? record.primary
      : typeof record.model === "string"
        ? record.model
        : null;
  return primary?.trim() || null;
}

function normalizeOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed || null;
}

export function getAgentConfigSummary(
  config: OpenClawConfig,
  agentId: string,
): AgentConfigSummary | null {
  const entry = findAgentConfig(config, agentId);
  if (!entry) {
    return null;
  }

  const defaults = config.agents?.defaults;
  const explicitName = normalizeOptionalString(entry.name);
  const explicitWorkspace = normalizeOptionalString(entry.workspace);
  const explicitModel = normalizeModelValue(entry.model);
  const skills = Array.isArray(entry.skills)
    ? entry.skills.filter((value): value is string => typeof value === "string")
    : null;

  return {
    id: agentId,
    name: explicitName,
    nameIsOverride: explicitName !== null,
    workspace:
      explicitWorkspace ?? normalizeOptionalString(defaults?.workspace),
    workspaceIsOverride: explicitWorkspace !== null,
    model: explicitModel ?? normalizeModelValue(defaults?.model),
    modelIsOverride: explicitModel !== null,
    skills,
  };
}

export function patchAgentConfig(
  config: OpenClawConfig,
  agentId: string,
  patch: AgentConfigPatch,
): OpenClawConfig {
  const list = config.agents?.list;
  if (!Array.isArray(list)) {
    throw new Error(`Agent "${agentId}" was not found in config.`);
  }

  const index = list.findIndex((entry) => entry?.id === agentId);
  if (index < 0) {
    throw new Error(`Agent "${agentId}" was not found in config.`);
  }

  const nextConfig = cloneConfig(config);
  const nextList = nextConfig.agents?.list ?? [];

  nextConfig.agents = {
    ...nextConfig.agents,
    list: nextList.map((entry, entryIndex) =>
      entryIndex === index
        ? Object.entries(patch).reduce(
            (current, [key, value]) => {
              if (value === null) {
                delete current[key];
                return current;
              }
              current[key] = value;
              return current;
            },
            { ...entry, id: entry.id } as AgentConfigEntry,
          )
        : { ...entry },
    ),
  };

  return nextConfig;
}

export function pickAgentPatch(input: Record<string, unknown>) {
  const patch: AgentConfigPatch = {};

  if (typeof input.name === "string") {
    patch.name = normalizeOptionalString(input.name);
  }
  if (typeof input.workspace === "string") {
    patch.workspace = normalizeOptionalString(input.workspace);
  }
  if (typeof input.model === "string") {
    patch.model = normalizeOptionalString(input.model);
  }

  return patch;
}
