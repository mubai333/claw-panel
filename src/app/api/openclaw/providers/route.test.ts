import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET } from "./route";

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
};

describe("GET /api/openclaw/providers", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
  });

  it("returns the provider overview for the active mode", async () => {
    const response = await GET();
    const payload = (await response.json()) as {
      mode: string;
      providers: Array<{ id: string; status: string }>;
    };

    expect(response.status).toBe(200);
    expect(payload.mode).toBe("mock");
    expect(payload.providers.find((entry) => entry.id === "openai")).toEqual(
      expect.objectContaining({
        status: "configured",
      }),
    );
  });
});
