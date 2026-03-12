import { describe, expect, it } from "vitest";

import {
  getAgentConfigSummary,
  patchAgentConfig,
  pickAgentPatch,
} from "./config";

describe("patchAgentConfig", () => {
  it("updates only the requested agent fields and preserves unrelated config", () => {
    const config = {
      agents: {
        defaults: {
          workspace: "/srv/openclaw/agents/default",
        },
        list: [
          {
            id: "main",
            name: "Main",
            model: "openai/gpt-4o-mini",
            workspace: "/srv/openclaw/agents/main",
          },
          {
            id: "ops",
            name: "Ops",
            model: "anthropic/claude-sonnet-4-5",
            workspace: "/srv/openclaw/agents/ops",
          },
        ],
      },
      channels: {
        telegram: {
          enabled: true,
        },
      },
    };

    const next = patchAgentConfig(config, "ops", {
      name: "Ops Assistant",
      model: "openai/gpt-4.1",
    });

    expect(next).toEqual({
      agents: {
        defaults: {
          workspace: "/srv/openclaw/agents/default",
        },
        list: [
          {
            id: "main",
            name: "Main",
            model: "openai/gpt-4o-mini",
            workspace: "/srv/openclaw/agents/main",
          },
          {
            id: "ops",
            name: "Ops Assistant",
            model: "openai/gpt-4.1",
            workspace: "/srv/openclaw/agents/ops",
          },
        ],
      },
      channels: {
        telegram: {
          enabled: true,
        },
      },
    });
    expect(next).not.toBe(config);
  });

  it("throws when the target agent does not exist", () => {
    const config = {
      agents: {
        list: [{ id: "main", name: "Main" }],
      },
    };

    expect(() =>
      patchAgentConfig(config, "missing", {
        name: "Nope",
      }),
    ).toThrow('Agent "missing" was not found in config.');
  });

  it("removes explicit overrides when a patch field is null", () => {
    const config = {
      agents: {
        defaults: {
          workspace: "/srv/openclaw/agents/default",
          model: "openai/gpt-4.1-mini",
        },
        list: [
          {
            id: "main",
            name: "Main",
            model: "openai/gpt-4.1",
            workspace: "/srv/openclaw/agents/main",
          },
        ],
      },
    };

    const next = patchAgentConfig(config, "main", {
      name: null,
      model: null,
      workspace: null,
    });

    expect(next).toEqual({
      agents: {
        defaults: {
          workspace: "/srv/openclaw/agents/default",
          model: "openai/gpt-4.1-mini",
        },
        list: [{ id: "main" }],
      },
    });
  });
});

describe("getAgentConfigSummary", () => {
  it("reports whether agent values are explicit overrides or inherited defaults", () => {
    const config = {
      agents: {
        defaults: {
          workspace: "/srv/openclaw/agents/default",
          model: "openai/gpt-4.1-mini",
        },
        list: [{ id: "main" }],
      },
    };

    expect(getAgentConfigSummary(config, "main")).toEqual({
      id: "main",
      name: null,
      workspace: "/srv/openclaw/agents/default",
      workspaceIsOverride: false,
      model: "openai/gpt-4.1-mini",
      modelIsOverride: false,
      nameIsOverride: false,
      skills: null,
    });
  });
});

describe("pickAgentPatch", () => {
  it("turns blank inputs into null so overrides can be removed", () => {
    expect(
      pickAgentPatch({
        name: "  ",
        workspace: "",
        model: " openai/gpt-5.4 ",
      }),
    ).toEqual({
      name: null,
      workspace: null,
      model: "openai/gpt-5.4",
    });
  });
});
