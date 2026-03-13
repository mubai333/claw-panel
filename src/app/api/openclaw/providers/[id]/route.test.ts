import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { PATCH } from "./route";

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
};

describe("PATCH /api/openclaw/providers/[id]", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
  });

  it("saves provider fields and returns the updated provider entry", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/openclaw/providers/openai", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          apiKey: "sk-test",
          baseUrl: "https://api.openai.com/v1",
        }),
      }),
      { params: Promise.resolve({ id: "openai" }) },
    );

    const payload = (await response.json()) as {
      provider: {
        id: string;
        status: string;
        apiKeyConfigured: boolean;
        baseUrl: string | null;
      };
    };

    expect(response.status).toBe(200);
    expect(payload.provider).toEqual(
      expect.objectContaining({
        id: "openai",
        status: "configured",
        apiKeyConfigured: true,
        baseUrl: "https://api.openai.com/v1",
      }),
    );
  });
});
