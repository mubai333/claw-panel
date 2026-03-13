import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET, PATCH } from "./route";

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
};

describe("/api/openclaw/models/assignments", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
  });

  it("returns the assignment workspace", async () => {
    const response = await GET();
    const payload = (await response.json()) as {
      workspace: {
        agents: Array<{ id: string; effectiveModel: string | null }>;
        options: Array<{ id: string }>;
      };
    };

    expect(response.status).toBe(200);
    expect(payload.workspace.agents.length).toBeGreaterThan(0);
    expect(payload.workspace.options.length).toBeGreaterThan(0);
  });

  it("updates an agent assignment from the shared pool", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/openclaw/models/assignments", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agentId: "main",
          model: "anthropic/claude-sonnet-4-5",
        }),
      }),
    );

    const payload = (await response.json()) as {
      workspace: {
        agents: Array<{ id: string; configuredModel: string | null }>;
      };
    };

    expect(response.status).toBe(200);
    expect(
      payload.workspace.agents.find((entry) => entry.id === "main")
        ?.configuredModel,
    ).toBe("anthropic/claude-sonnet-4-5");
  });
});
