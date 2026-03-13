import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET, PATCH } from "./route";

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
};

describe("/api/openclaw/models/defaults", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
  });

  it("returns the default policy workspace", async () => {
    const response = await GET();
    const payload = (await response.json()) as {
      workspace: {
        primary: string | null;
        fallbacks: string[];
        options: Array<{ id: string }>;
      };
    };

    expect(response.status).toBe(200);
    expect(payload.workspace.options.length).toBeGreaterThan(0);
    expect(payload.workspace.primary).toBeTruthy();
  });

  it("saves the selected primary and fallback defaults", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/openclaw/models/defaults", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          primary: "openai/gpt-4.1",
          fallbacks: ["anthropic/claude-sonnet-4-5"],
        }),
      }),
    );

    const payload = (await response.json()) as {
      workspace: {
        primary: string | null;
        fallbacks: string[];
      };
    };

    expect(response.status).toBe(200);
    expect(payload.workspace.primary).toBe("openai/gpt-4.1");
    expect(payload.workspace.fallbacks).toEqual(["anthropic/claude-sonnet-4-5"]);
  });
});
