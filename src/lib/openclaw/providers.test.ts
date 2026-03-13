import { describe, expect, it } from "vitest";

import {
  getProvidersOverview,
  patchProviderConfig,
  pickProviderPatch,
} from "./providers";

describe("getProvidersOverview", () => {
  it("maps provider catalog entries with configured and incomplete states", () => {
    const overview = getProvidersOverview({
      models: {
        providers: {
          openai: {
            apiKey: "sk-openai",
            baseUrl: "https://api.openai.com/v1",
          },
          anthropic: {
            baseUrl: "https://api.anthropic.com",
          },
        },
      },
    });

    expect(overview.find((entry) => entry.id === "openai")).toEqual(
      expect.objectContaining({
        id: "openai",
        supportLevel: "full",
        status: "configured",
        apiKeyConfigured: true,
        baseUrl: "https://api.openai.com/v1",
        defaultBaseUrl: "https://api.openai.com/v1",
      }),
    );
    expect(overview.find((entry) => entry.id === "anthropic")).toEqual(
      expect.objectContaining({
        id: "anthropic",
        supportLevel: "full",
        status: "incomplete",
        apiKeyConfigured: false,
        baseUrl: "https://api.anthropic.com",
        defaultBaseUrl: "https://api.anthropic.com",
      }),
    );
    expect(overview.find((entry) => entry.id === "google-gemini-cli")).toEqual(
      expect.objectContaining({
        supportLevel: "planned",
        status: "coming_soon",
      }),
    );
  });

  it("surfaces upstream default base URLs without treating them as explicit config", () => {
    const overview = getProvidersOverview({
      models: {
        providers: {
          openai: {
            apiKey: "sk-openai",
          },
        },
      },
    });

    expect(overview.find((entry) => entry.id === "openrouter")).toEqual(
      expect.objectContaining({
        status: "not_configured",
        apiKeyConfigured: false,
        baseUrl: null,
        defaultBaseUrl: "https://openrouter.ai/api/v1",
      }),
    );
    expect(overview.find((entry) => entry.id === "openai")).toEqual(
      expect.objectContaining({
        status: "incomplete",
        apiKeyConfigured: true,
        baseUrl: null,
        defaultBaseUrl: "https://api.openai.com/v1",
      }),
    );
    expect(overview.find((entry) => entry.id === "cloudflare-ai-gateway")).toEqual(
      expect.objectContaining({
        baseUrl: null,
        defaultBaseUrl: null,
      }),
    );
  });
});

describe("patchProviderConfig", () => {
  it("writes provider fields into models.providers without disturbing other config", () => {
    const next = patchProviderConfig(
      {
        agents: {
          list: [{ id: "main" }],
        },
        models: {
          providers: {
            openai: {
              apiKey: "sk-old",
            },
          },
        },
      },
      "openai",
      {
        apiKey: "sk-new",
        baseUrl: "https://api.openai.com/v1",
      },
    );

    expect(next).toEqual({
      agents: {
        list: [{ id: "main" }],
      },
      models: {
        providers: {
          openai: {
            apiKey: "sk-new",
            baseUrl: "https://api.openai.com/v1",
          },
        },
      },
    });
  });

  it("removes blank provider fields so the config stays sparse", () => {
    const next = patchProviderConfig(
      {
        models: {
          providers: {
            openai: {
              apiKey: "sk-old",
              baseUrl: "https://api.openai.com/v1",
            },
          },
        },
      },
      "openai",
      {
        apiKey: null,
        baseUrl: null,
      },
    );

    expect(next).toEqual({
      models: {
        providers: {},
      },
    });
  });
});

describe("pickProviderPatch", () => {
  it("trims incoming string inputs and converts blanks to null", () => {
    expect(
      pickProviderPatch({
        apiKey: "  secret  ",
        baseUrl: "   ",
      }),
    ).toEqual({
      apiKey: "secret",
      baseUrl: null,
    });
  });
});
