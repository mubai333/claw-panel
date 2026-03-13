import type { OpenClawConfig } from "./config";
import type { OpenClawProviderSummary } from "./types";

type ProviderSupportLevel = OpenClawProviderSummary["supportLevel"];
type ProviderStatus = OpenClawProviderSummary["status"];
type ProviderPatch = {
  apiKey?: string | null;
  baseUrl?: string | null;
};

type ProviderCatalogEntry = {
  id: string;
  name: string;
  supportLevel: ProviderSupportLevel;
  defaultBaseUrl?: string | null;
};

const PROVIDER_CATALOG: ProviderCatalogEntry[] = [
  {
    id: "openai",
    name: "OpenAI",
    supportLevel: "full",
    defaultBaseUrl: "https://api.openai.com/v1",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    supportLevel: "full",
    defaultBaseUrl: "https://api.anthropic.com",
  },
  {
    id: "google",
    name: "Google",
    supportLevel: "full",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    supportLevel: "full",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
  },
  {
    id: "mistral",
    name: "Mistral",
    supportLevel: "full",
    defaultBaseUrl: "https://api.mistral.ai/v1",
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    supportLevel: "full",
    defaultBaseUrl: "https://router.huggingface.co/v1",
  },
  {
    id: "moonshot",
    name: "Moonshot",
    supportLevel: "full",
    defaultBaseUrl: "https://api.moonshot.ai/v1",
  },
  {
    id: "zai",
    name: "Z.ai",
    supportLevel: "full",
    defaultBaseUrl: "https://api.z.ai/api/paas/v4",
  },
  {
    id: "venice",
    name: "Venice",
    supportLevel: "full",
    defaultBaseUrl: "https://api.venice.ai/api/v1",
  },
  {
    id: "qianfan",
    name: "Qianfan",
    supportLevel: "full",
    defaultBaseUrl: "https://qianfan.baidubce.com/v2",
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    supportLevel: "full",
    defaultBaseUrl: "https://integrate.api.nvidia.com/v1",
  },
  {
    id: "ollama",
    name: "Ollama",
    supportLevel: "advanced",
    defaultBaseUrl: "http://127.0.0.1:11434",
  },
  {
    id: "vllm",
    name: "vLLM",
    supportLevel: "advanced",
    defaultBaseUrl: "http://127.0.0.1:8000/v1",
  },
  {
    id: "vercel-ai-gateway",
    name: "Vercel AI Gateway",
    supportLevel: "advanced",
    defaultBaseUrl: "https://ai-gateway.vercel.sh",
  },
  {
    id: "cloudflare-ai-gateway",
    name: "Cloudflare AI Gateway",
    supportLevel: "advanced",
  },
  { id: "bedrock", name: "Bedrock", supportLevel: "advanced" },
  {
    id: "openai-codex",
    name: "OpenAI Codex",
    supportLevel: "planned",
    defaultBaseUrl: "https://chatgpt.com/backend-api",
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    supportLevel: "planned",
    defaultBaseUrl: "https://api.individual.githubcopilot.com",
  },
  {
    id: "google-antigravity",
    name: "Google Antigravity",
    supportLevel: "planned",
  },
  {
    id: "google-gemini-cli",
    name: "Google Gemini CLI",
    supportLevel: "planned",
  },
  {
    id: "qwen-portal",
    name: "Qwen Portal",
    supportLevel: "planned",
    defaultBaseUrl: "https://portal.qwen.ai/v1",
  },
  {
    id: "opencode",
    name: "OpenCode",
    supportLevel: "planned",
    defaultBaseUrl: "https://opencode.ai/zen/v1",
  },
  {
    id: "kilocode",
    name: "KiloCode",
    supportLevel: "planned",
    defaultBaseUrl: "https://api.kilo.ai/api/gateway/",
  },
  {
    id: "synthetic",
    name: "Synthetic",
    supportLevel: "planned",
    defaultBaseUrl: "https://api.synthetic.new/anthropic",
  },
  {
    id: "litellm",
    name: "LiteLLM",
    supportLevel: "planned",
    defaultBaseUrl: "http://localhost:4000",
  },
  {
    id: "minimax",
    name: "MiniMax",
    supportLevel: "planned",
    defaultBaseUrl: "https://api.minimax.io/anthropic",
  },
  {
    id: "xiaomi",
    name: "Xiaomi",
    supportLevel: "planned",
    defaultBaseUrl: "https://api.xiaomimimo.com/anthropic",
  },
  { id: "glm", name: "GLM", supportLevel: "planned" },
];

function cloneConfig<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed || null;
}

function getProviderStatus(input: {
  supportLevel: ProviderSupportLevel;
  apiKeyConfigured: boolean;
  baseUrl: string | null;
}): ProviderStatus {
  if (input.supportLevel === "planned") {
    return "coming_soon";
  }
  if (input.apiKeyConfigured && input.baseUrl) {
    return "configured";
  }
  if (input.apiKeyConfigured || input.baseUrl) {
    return "incomplete";
  }
  return "not_configured";
}

export function getProvidersOverview(
  config: OpenClawConfig,
): OpenClawProviderSummary[] {
  const providers = config.models?.providers ?? {};

  return PROVIDER_CATALOG.map((entry) => {
    const raw = providers[entry.id] ?? {};
    const apiKey =
      normalizeOptionalString(raw.apiKey) ??
      normalizeOptionalString(raw.api_key) ??
      normalizeOptionalString(raw.token);
    const baseUrl =
      normalizeOptionalString(raw.baseUrl) ??
      normalizeOptionalString(raw.base_url) ??
      normalizeOptionalString(raw.endpoint);
    const defaultBaseUrl = normalizeOptionalString(entry.defaultBaseUrl);

    return {
      id: entry.id,
      name: entry.name,
      supportLevel: entry.supportLevel,
      status: getProviderStatus({
        supportLevel: entry.supportLevel,
        apiKeyConfigured: apiKey !== null,
        baseUrl,
      }),
      apiKeyConfigured: apiKey !== null,
      baseUrl,
      defaultBaseUrl,
    };
  });
}

export function getProviderSummary(
  config: OpenClawConfig,
  providerId: string,
): OpenClawProviderSummary {
  const provider = getProvidersOverview(config).find(
    (entry) => entry.id === providerId,
  );
  if (!provider) {
    throw new Error(`Provider "${providerId}" is not supported.`);
  }
  return provider;
}

export function pickProviderPatch(input: Record<string, unknown>): ProviderPatch {
  const patch: ProviderPatch = {};

  if ("apiKey" in input) {
    patch.apiKey = normalizeOptionalString(input.apiKey);
  }
  if ("baseUrl" in input) {
    patch.baseUrl = normalizeOptionalString(input.baseUrl);
  }

  return patch;
}

export function patchProviderConfig(
  config: OpenClawConfig,
  providerId: string,
  patch: ProviderPatch,
): OpenClawConfig {
  const provider = PROVIDER_CATALOG.find((entry) => entry.id === providerId);
  if (!provider) {
    throw new Error(`Provider "${providerId}" is not supported.`);
  }

  const nextConfig = cloneConfig(config);
  const providerConfig = {
    ...(nextConfig.models?.providers?.[providerId] ?? {}),
  };

  if (patch.apiKey !== undefined) {
    if (patch.apiKey === null) {
      delete providerConfig.apiKey;
    } else {
      providerConfig.apiKey = patch.apiKey;
    }
  }

  if (patch.baseUrl !== undefined) {
    if (patch.baseUrl === null) {
      delete providerConfig.baseUrl;
    } else {
      providerConfig.baseUrl = patch.baseUrl;
    }
  }

  const nextProviders = {
    ...(nextConfig.models?.providers ?? {}),
  };

  if (Object.keys(providerConfig).length === 0) {
    delete nextProviders[providerId];
  } else {
    nextProviders[providerId] = providerConfig;
  }

  nextConfig.models = {
    ...(nextConfig.models ?? {}),
    providers: nextProviders,
  };

  return nextConfig;
}
