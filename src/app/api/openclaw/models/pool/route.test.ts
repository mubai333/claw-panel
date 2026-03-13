import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET, PATCH } from "./route";

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
};

describe("/api/openclaw/models/pool", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
  });

  it("returns the provider-scoped model pool workspace", async () => {
    const response = await GET();
    const payload = (await response.json()) as {
      workspace: {
        providers: Array<{
          id: string;
          candidates: Array<{ id: string; selected: boolean }>;
        }>;
      };
    };

    expect(response.status).toBe(200);
    expect(
      payload.workspace.providers.find((entry) => entry.id === "openai")
        ?.candidates.length,
    ).toBeGreaterThan(0);
  });

  it("updates selection state for a model in the shared pool", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/openclaw/models/pool", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          modelId: "openai/gpt-4.1",
          selected: true,
        }),
      }),
    );

    const payload = (await response.json()) as {
      workspace: {
        providers: Array<{
          id: string;
          candidates: Array<{ id: string; selected: boolean }>;
        }>;
      };
    };

    expect(response.status).toBe(200);
    expect(
      payload.workspace.providers
        .find((entry) => entry.id === "openai")
        ?.candidates.find((entry) => entry.id === "openai/gpt-4.1")?.selected,
    ).toBe(true);
  });
});
