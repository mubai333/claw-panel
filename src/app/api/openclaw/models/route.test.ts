import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET } from "./route";

const originalEnv = {
  OPENCLAW_DATA_MODE: process.env.OPENCLAW_DATA_MODE,
};

describe("GET /api/openclaw/models", () => {
  beforeEach(() => {
    process.env.OPENCLAW_DATA_MODE = "mock";
  });

  afterEach(() => {
    process.env.OPENCLAW_DATA_MODE = originalEnv.OPENCLAW_DATA_MODE;
  });

  it("returns the models overview for the active mode", async () => {
    const response = await GET();
    const payload = (await response.json()) as {
      mode: string;
      overview: {
        defaults: {
          primary: string | null;
          fallbacks: string[];
        };
        pool: Array<{ id: string }>;
      };
    };

    expect(response.status).toBe(200);
    expect(payload.mode).toBe("mock");
    expect(payload.overview.defaults.primary).toBeTruthy();
    expect(payload.overview.pool.length).toBeGreaterThan(0);
  });
});
