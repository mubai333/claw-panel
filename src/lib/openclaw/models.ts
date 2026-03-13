import {
  getAgentConfigSummary,
  patchAgentConfig,
  type OpenClawConfig,
} from "./config";
import { getProvidersOverview } from "./providers";
import type {
  AgentModelUsage,
  AssignmentWorkspace,
  DefaultPolicyWorkspace,
  ModelPoolProviderWorkspace,
  ModelPoolWorkspace,
  ModelPoolEntry,
  ModelProviderSummary,
  ModelsOverview,
} from "./types";

const MODEL_CATALOG: Record<string, Array<{ id: string; label: string }>> = {
  openai: [
    { id: "openai/gpt-4.1", label: "GPT-4.1" },
    { id: "openai/gpt-4.1-mini", label: "GPT-4.1 mini" },
    { id: "openai/gpt-4o-mini", label: "GPT-4o mini" },
  ],
  anthropic: [
    { id: "anthropic/claude-sonnet-4-5", label: "Claude Sonnet 4.5" },
    { id: "anthropic/claude-opus-4.1", label: "Claude Opus 4.1" },
  ],
  google: [
    { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro" },
    { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  ],
};

type SelectableModelOption = {
  id: string;
  label: string;
  providerId: string;
};

function normalizeString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed || null;
}

function normalizeModelId(value: unknown): string | null {
  if (typeof value === "string") {
    return normalizeString(value);
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  return (
    normalizeString(record.id) ??
    normalizeString(record.model) ??
    normalizeString(record.primary)
  );
}

function normalizeModelLabel(value: unknown, modelId: string) {
  if (!value || typeof value !== "object") {
    return modelId;
  }

  const record = value as Record<string, unknown>;
  return (
    normalizeString(record.label) ??
    normalizeString(record.name) ??
    normalizeString(record.id) ??
    normalizeString(record.model) ??
    modelId
  );
}

function normalizeFallbacks(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const result: string[] = [];
  const seen = new Set<string>();

  for (const entry of value) {
    const modelId = normalizeModelId(entry);
    if (!modelId || seen.has(modelId)) {
      continue;
    }
    seen.add(modelId);
    result.push(modelId);
  }

  return result;
}

function getDefaultModelPolicy(config: OpenClawConfig) {
  const rawModel = config.agents?.defaults?.model;

  if (typeof rawModel === "string") {
    return {
      primary: normalizeString(rawModel),
      fallbacks: [],
    };
  }

  if (!rawModel || typeof rawModel !== "object") {
    return {
      primary: null,
      fallbacks: [],
    };
  }

  const record = rawModel as Record<string, unknown>;
  return {
    primary:
      normalizeString(record.primary) ??
      normalizeString(record.model) ??
      null,
    fallbacks: normalizeFallbacks(record.fallbacks),
  };
}

function getProviderId(modelId: string) {
  const slashIndex = modelId.indexOf("/");
  if (slashIndex <= 0) {
    return "unscoped";
  }
  return modelId.slice(0, slashIndex);
}

function compareModelIds(left: string, right: string) {
  return left.localeCompare(right);
}

function compareSelectableModelOptions(
  left: SelectableModelOption,
  right: SelectableModelOption,
) {
  const providerCompare = left.providerId.localeCompare(right.providerId);
  if (providerCompare !== 0) {
    return providerCompare;
  }
  return left.label.localeCompare(right.label);
}

function cloneConfig<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function buildAgentUsage(config: OpenClawConfig): AgentModelUsage[] {
  const list = config.agents?.list;
  if (!Array.isArray(list)) {
    return [];
  }

  return list
    .map((entry) => getAgentConfigSummary(config, entry.id))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .map((entry) => ({
      id: entry.id,
      name: entry.name ?? entry.id,
      effectiveModel: entry.model,
      source:
        entry.model === null
          ? "none"
          : entry.modelIsOverride
            ? "override"
            : "default",
    }));
}

function getConfiguredProviderIds(config: OpenClawConfig) {
  return new Set(
    getProvidersOverview(config)
      .filter((provider) => provider.supportLevel !== "planned")
      .filter(
        (provider) =>
          provider.status === "configured" || provider.status === "incomplete",
      )
      .map((provider) => provider.id),
  );
}

function getSelectableModelOptions(config: OpenClawConfig): SelectableModelOption[] {
  const options = new Map<string, SelectableModelOption>();
  const configuredProviderIds = getConfiguredProviderIds(config);

  for (const providerId of configuredProviderIds) {
    for (const candidate of MODEL_CATALOG[providerId] ?? []) {
      options.set(candidate.id, {
        id: candidate.id,
        label: candidate.label,
        providerId,
      });
    }
  }

  const defaults = getDefaultModelPolicy(config);
  const activeIds = [
    defaults.primary,
    ...defaults.fallbacks,
    ...buildAgentUsage(config).map((agent) => agent.effectiveModel),
  ]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index);

  for (const modelId of activeIds) {
    if (options.has(modelId)) {
      continue;
    }

    options.set(modelId, {
      id: modelId,
      label: modelId,
      providerId: getProviderId(modelId),
    });
  }

  return Array.from(options.values()).sort(compareSelectableModelOptions);
}

export function getModelsOverview(config: OpenClawConfig): ModelsOverview {
  const defaults = getDefaultModelPolicy(config);
  const agents = buildAgentUsage(config);
  const configuredPool = Array.isArray(config.agents?.defaults?.models)
    ? config.agents?.defaults?.models
    : [];

  const usageByModel = new Map<string, string[]>();
  for (const agent of agents) {
    if (!agent.effectiveModel) {
      continue;
    }

    const usedBy = usageByModel.get(agent.effectiveModel) ?? [];
    usedBy.push(agent.id);
    usageByModel.set(agent.effectiveModel, usedBy);
  }

  const poolMap = new Map<string, ModelPoolEntry>();
  const configuredOrder: string[] = [];

  for (const entry of configuredPool) {
    const modelId = normalizeModelId(entry);
    if (!modelId || poolMap.has(modelId)) {
      continue;
    }

    configuredOrder.push(modelId);
    poolMap.set(modelId, {
      id: modelId,
      label: normalizeModelLabel(entry, modelId),
      providerId: getProviderId(modelId),
      source: "configured",
      isDefaultPrimary: false,
      isDefaultFallback: false,
      usedByAgents: [],
    });
  }

  const inferredIds = [
    defaults.primary,
    ...defaults.fallbacks,
    ...agents.map((agent) => agent.effectiveModel),
  ]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index);

  for (const modelId of inferredIds) {
    if (poolMap.has(modelId)) {
      continue;
    }

    poolMap.set(modelId, {
      id: modelId,
      label: modelId,
      providerId: getProviderId(modelId),
      source: "inferred",
      isDefaultPrimary: false,
      isDefaultFallback: false,
      usedByAgents: [],
    });
  }

  const inferredOrder = Array.from(poolMap.keys())
    .filter((modelId) => !configuredOrder.includes(modelId))
    .sort(compareModelIds);

  const orderedIds =
    configuredOrder.length > 0
      ? [...configuredOrder, ...inferredOrder]
      : inferredOrder;

  const pool = orderedIds.map((modelId) => {
    const entry = poolMap.get(modelId);
    if (!entry) {
      throw new Error(`Model "${modelId}" could not be resolved.`);
    }

    return {
      ...entry,
      isDefaultPrimary: defaults.primary === modelId,
      isDefaultFallback: defaults.fallbacks.includes(modelId),
      usedByAgents: usageByModel.get(modelId) ?? [],
    };
  });

  const providers = Array.from(
    pool.reduce((summary, entry) => {
      const current = summary.get(entry.providerId) ?? {
        id: entry.providerId,
        modelCount: 0,
      };
      summary.set(entry.providerId, {
        ...current,
        modelCount: current.modelCount + 1,
      });
      return summary;
    }, new Map<string, ModelProviderSummary>()),
  )
    .map(([, entry]) => entry)
    .sort((left, right) => left.id.localeCompare(right.id));

  return {
    defaults,
    pool,
    providers,
    agents,
  };
}

export function getModelPoolWorkspace(config: OpenClawConfig): ModelPoolWorkspace {
  const selectedIds = new Set(
    Array.isArray(config.agents?.defaults?.models)
      ? config.agents?.defaults?.models
          .map((entry) => normalizeModelId(entry))
          .filter((value): value is string => Boolean(value))
      : [],
  );

  const providers = getProvidersOverview(config)
    .filter((provider) => provider.supportLevel !== "planned")
    .map((provider): ModelPoolProviderWorkspace => ({
      id: provider.id,
      name: provider.name,
      configured: provider.status === "configured" || provider.status === "incomplete",
      candidates: (MODEL_CATALOG[provider.id] ?? []).map((candidate) => ({
        ...candidate,
        selected: selectedIds.has(candidate.id),
      })),
    }))
    .filter((provider) => provider.candidates.length > 0)
    .sort((left, right) => left.name.localeCompare(right.name));

  return {
    providers,
    selectedCount: selectedIds.size,
  };
}

export function patchModelPoolSelection(
  config: OpenClawConfig,
  input: {
    modelId: string;
    selected: boolean;
  },
): OpenClawConfig {
  const modelId = normalizeString(input.modelId);
  if (!modelId) {
    throw new Error("modelId is required.");
  }

  const nextConfig = cloneConfig(config);
  const currentModels = Array.isArray(nextConfig.agents?.defaults?.models)
    ? nextConfig.agents?.defaults?.models
        .map((entry) => normalizeModelId(entry))
        .filter((value): value is string => Boolean(value))
    : [];

  const nextModels = input.selected
    ? currentModels.includes(modelId)
      ? currentModels
      : [...currentModels, modelId]
    : currentModels.filter((entry) => entry !== modelId);

  nextConfig.agents = {
    ...(nextConfig.agents ?? {}),
    defaults: {
      ...(nextConfig.agents?.defaults ?? {}),
      models: nextModels,
    },
  };

  return nextConfig;
}

export function getDefaultPolicyWorkspace(
  config: OpenClawConfig,
): DefaultPolicyWorkspace {
  const defaults = getDefaultModelPolicy(config);
  const options = getSelectableModelOptions(config);

  return {
    primary: defaults.primary,
    fallbacks: defaults.fallbacks,
    options: options.map((entry) => ({
      id: entry.id,
      label: entry.label,
      providerId: entry.providerId,
      selectedAsPrimary: defaults.primary === entry.id,
      selectedAsFallback: defaults.fallbacks.includes(entry.id),
    })),
  };
}

export function patchDefaultModelPolicy(
  config: OpenClawConfig,
  input: {
    primary: string | null;
    fallbacks: string[];
  },
): OpenClawConfig {
  const optionIds = new Set(getSelectableModelOptions(config).map((entry) => entry.id));

  const primary = normalizeString(input.primary);
  const fallbacks = input.fallbacks
    .map((entry) => normalizeString(entry))
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index)
    .filter((value) => value !== primary);

  if (primary && !optionIds.has(primary)) {
    throw new Error(
      `Default model "${primary}" is not available from the configured provider catalog.`,
    );
  }

  for (const fallback of fallbacks) {
    if (!optionIds.has(fallback)) {
      throw new Error(
        `Fallback model "${fallback}" is not available from the configured provider catalog.`,
      );
    }
  }

  const nextConfig = cloneConfig(config);
  nextConfig.agents = {
    ...(nextConfig.agents ?? {}),
    defaults: {
      ...(nextConfig.agents?.defaults ?? {}),
      model: {
        primary,
        fallbacks,
      },
    },
  };

  return nextConfig;
}

export function getAssignmentWorkspace(
  config: OpenClawConfig,
): AssignmentWorkspace {
  const defaults = getDefaultPolicyWorkspace(config);
  const list = config.agents?.list;

  const agents = Array.isArray(list)
    ? list
        .map((entry) => getAgentConfigSummary(config, entry.id))
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
        .map((entry) => ({
          id: entry.id,
          name: entry.name ?? entry.id,
          configuredModel: entry.modelIsOverride ? entry.model : null,
          effectiveModel: entry.model,
          usesDefault: !entry.modelIsOverride,
        }))
    : [];

  return {
    options: defaults.options,
    agents,
  };
}

export function patchAgentModelAssignment(
  config: OpenClawConfig,
  input: {
    agentId: string;
    model: string | null;
  },
): OpenClawConfig {
  const model = normalizeString(input.model);

  if (model) {
    const poolIds = new Set(
      Array.isArray(config.agents?.defaults?.models)
        ? config.agents?.defaults?.models
            .map((entry) => normalizeModelId(entry))
            .filter((value): value is string => Boolean(value))
        : [],
    );

    if (!poolIds.has(model)) {
      throw new Error(`Agent model "${model}" is not in the shared pool.`);
    }
  }

  return patchAgentConfig(config, input.agentId, {
    model: model ?? null,
  });
}
