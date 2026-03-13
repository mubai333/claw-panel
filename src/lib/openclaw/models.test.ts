import { describe, expect, it } from "vitest";

import {
  getAssignmentWorkspace,
  getDefaultPolicyWorkspace,
  getModelPoolWorkspace,
  getModelsOverview,
  patchAgentModelAssignment,
  patchDefaultModelPolicy,
  patchModelPoolSelection,
} from "./models";

describe("getModelsOverview", () => {
  it("maps an explicit shared pool with defaults and provider summaries", () => {
    const overview = getModelsOverview({
      agents: {
        defaults: {
          models: [
            "openai/gpt-4.1",
            "anthropic/claude-sonnet-4-5",
            { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
          ],
          model: {
            primary: "openai/gpt-4.1",
            fallbacks: ["anthropic/claude-sonnet-4-5"],
          },
        },
        list: [
          { id: "main", name: "Main" },
          { id: "ops", name: "Ops", model: "anthropic/claude-sonnet-4-5" },
        ],
      },
    });

    expect(overview.defaults).toEqual({
      primary: "openai/gpt-4.1",
      fallbacks: ["anthropic/claude-sonnet-4-5"],
    });
    expect(overview.pool).toEqual([
      expect.objectContaining({
        id: "openai/gpt-4.1",
        providerId: "openai",
        source: "configured",
        isDefaultPrimary: true,
        isDefaultFallback: false,
      }),
      expect.objectContaining({
        id: "anthropic/claude-sonnet-4-5",
        providerId: "anthropic",
        source: "configured",
        isDefaultPrimary: false,
        isDefaultFallback: true,
      }),
      expect.objectContaining({
        id: "google/gemini-2.5-flash",
        providerId: "google",
        label: "Gemini 2.5 Flash",
      }),
    ]);
    expect(overview.providers).toEqual([
      expect.objectContaining({ id: "anthropic", modelCount: 1 }),
      expect.objectContaining({ id: "google", modelCount: 1 }),
      expect.objectContaining({ id: "openai", modelCount: 1 }),
    ]);
    expect(overview.agents).toEqual([
      expect.objectContaining({
        id: "main",
        effectiveModel: "openai/gpt-4.1",
        source: "default",
      }),
      expect.objectContaining({
        id: "ops",
        effectiveModel: "anthropic/claude-sonnet-4-5",
        source: "override",
      }),
    ]);
  });

  it("infers the pool from active usage when explicit pool entries are absent", () => {
    const overview = getModelsOverview({
      agents: {
        defaults: {
          model: {
            primary: "openai/gpt-4.1-mini",
            fallbacks: ["openai/gpt-4o-mini"],
          },
        },
        list: [
          { id: "main", model: "openai/gpt-4.1-mini" },
          { id: "ops", model: "anthropic/claude-sonnet-4-5" },
        ],
      },
    });

    expect(overview.pool).toEqual([
      expect.objectContaining({
        id: "anthropic/claude-sonnet-4-5",
        source: "inferred",
      }),
      expect.objectContaining({
        id: "openai/gpt-4.1-mini",
        source: "inferred",
        isDefaultPrimary: true,
      }),
      expect.objectContaining({
        id: "openai/gpt-4o-mini",
        source: "inferred",
        isDefaultFallback: true,
      }),
    ]);
  });

  it("exposes provider-scoped candidate models for the model pool workspace", () => {
    const workspace = getModelPoolWorkspace({
      models: {
        providers: {
          openai: {
            apiKey: "sk-openai",
          },
          anthropic: {
            apiKey: "sk-anthropic",
          },
        },
      },
      agents: {
        defaults: {
          models: ["openai/gpt-4.1-mini"],
        },
      },
    });

    expect(workspace.providers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "anthropic",
          configured: true,
        }),
        expect.objectContaining({
          id: "openai",
          configured: true,
        }),
      ]),
    );
    expect(workspace.providers.find((entry) => entry.id === "openai")?.candidates)
      .toEqual(
        expect.arrayContaining([
        expect.objectContaining({
          id: "openai/gpt-4.1",
          selected: false,
        }),
        expect.objectContaining({
          id: "openai/gpt-4.1-mini",
          selected: true,
        }),
      ]),
    );
  });

  it("keeps provider workspaces visible before providers are fully configured", () => {
    const workspace = getModelPoolWorkspace({
      models: {
        providers: {},
      },
    });

    expect(workspace.providers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "openai",
          configured: false,
        }),
        expect.objectContaining({
          id: "anthropic",
          configured: false,
        }),
        expect.objectContaining({
          id: "google",
          configured: false,
        }),
      ]),
    );
  });
});

describe("patchModelPoolSelection", () => {
  it("adds a selected model to the shared pool while preserving existing entries", () => {
    const next = patchModelPoolSelection(
      {
        agents: {
          defaults: {
            models: ["openai/gpt-4.1-mini"],
          },
        },
      },
      {
        modelId: "openai/gpt-4.1",
        selected: true,
      },
    );

    expect(next.agents?.defaults?.models).toEqual([
      "openai/gpt-4.1-mini",
      "openai/gpt-4.1",
    ]);
  });

  it("removes a deselected model from the shared pool", () => {
    const next = patchModelPoolSelection(
      {
        agents: {
          defaults: {
            models: ["openai/gpt-4.1-mini", "openai/gpt-4.1"],
          },
        },
      },
      {
        modelId: "openai/gpt-4.1-mini",
        selected: false,
      },
    );

    expect(next.agents?.defaults?.models).toEqual(["openai/gpt-4.1"]);
  });
});

describe("default model policy", () => {
  it("builds a workspace from configured provider catalogs and current defaults", () => {
    const workspace = getDefaultPolicyWorkspace({
      models: {
        providers: {
          openai: {
            apiKey: "sk-openai",
          },
        },
      },
      agents: {
        defaults: {
          model: {
            primary: "openai/gpt-4.1",
            fallbacks: ["openai/gpt-4.1-mini"],
          },
        },
      },
    });

    expect(workspace.options).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "openai/gpt-4.1",
          selectedAsPrimary: true,
        }),
        expect.objectContaining({
          id: "openai/gpt-4.1-mini",
          selectedAsFallback: true,
        }),
      ]),
    );
    expect(workspace.primary).toBe("openai/gpt-4.1");
    expect(workspace.fallbacks).toEqual(["openai/gpt-4.1-mini"]);
  });

  it("writes the global default model back into agents.defaults.model", () => {
    const next = patchDefaultModelPolicy(
      {
        models: {
          providers: {
            openai: {
              apiKey: "sk-openai",
            },
          },
        },
        agents: {
          defaults: {},
        },
      },
      {
        primary: "openai/gpt-4.1",
        fallbacks: ["openai/gpt-4.1-mini"],
      },
    );

    expect(next.agents?.defaults?.model).toEqual({
      primary: "openai/gpt-4.1",
      fallbacks: ["openai/gpt-4.1-mini"],
    });
  });

  it("rejects defaults that are not part of the available provider catalog", () => {
    expect(() =>
      patchDefaultModelPolicy(
        {
          models: {
            providers: {
              openai: {
                apiKey: "sk-openai",
              },
            },
          },
          agents: {
            defaults: {},
          },
        },
        {
          primary: "anthropic/claude-sonnet-4-5",
          fallbacks: [],
        },
      ),
    ).toThrow(
      'Default model "anthropic/claude-sonnet-4-5" is not available from the configured provider catalog.',
    );
  });
});

describe("agent model assignment", () => {
  it("builds a cross-agent assignment workspace from the shared pool", () => {
    const workspace = getAssignmentWorkspace({
      agents: {
        defaults: {
          models: ["openai/gpt-4.1", "anthropic/claude-sonnet-4-5"],
          model: {
            primary: "openai/gpt-4.1",
            fallbacks: [],
          },
        },
        list: [
          { id: "main", name: "Main" },
          { id: "ops", name: "Ops", model: "anthropic/claude-sonnet-4-5" },
        ],
      },
    });

    expect(workspace.options).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "openai/gpt-4.1" }),
        expect.objectContaining({ id: "anthropic/claude-sonnet-4-5" }),
      ]),
    );
    expect(workspace.agents).toEqual([
      expect.objectContaining({
        id: "main",
        configuredModel: null,
        effectiveModel: "openai/gpt-4.1",
        usesDefault: true,
      }),
      expect.objectContaining({
        id: "ops",
        configuredModel: "anthropic/claude-sonnet-4-5",
        effectiveModel: "anthropic/claude-sonnet-4-5",
        usesDefault: false,
      }),
    ]);
  });

  it("writes an explicit agent model override when the model is in the shared pool", () => {
    const next = patchAgentModelAssignment(
      {
        agents: {
          defaults: {
            models: ["openai/gpt-4.1", "anthropic/claude-sonnet-4-5"],
          },
          list: [{ id: "main" }],
        },
      },
      {
        agentId: "main",
        model: "anthropic/claude-sonnet-4-5",
      },
    );

    expect(next.agents?.list).toEqual([
      {
        id: "main",
        model: "anthropic/claude-sonnet-4-5",
      },
    ]);
  });

  it("removes the override when the agent is switched back to defaults", () => {
    const next = patchAgentModelAssignment(
      {
        agents: {
          defaults: {
            models: ["openai/gpt-4.1"],
          },
          list: [{ id: "main", model: "openai/gpt-4.1" }],
        },
      },
      {
        agentId: "main",
        model: null,
      },
    );

    expect(next.agents?.list).toEqual([{ id: "main" }]);
  });

  it("rejects an override that is not part of the shared pool", () => {
    expect(() =>
      patchAgentModelAssignment(
        {
          agents: {
            defaults: {
              models: ["openai/gpt-4.1"],
            },
            list: [{ id: "main" }],
          },
        },
        {
          agentId: "main",
          model: "anthropic/claude-sonnet-4-5",
        },
      ),
    ).toThrow('Agent model "anthropic/claude-sonnet-4-5" is not in the shared pool.');
  });
});
