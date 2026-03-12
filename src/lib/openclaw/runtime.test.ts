import { describe, expect, it } from "vitest";

import { getAgentRuntimeSummary } from "./runtime";

describe("getAgentRuntimeSummary", () => {
  const health = {
    agents: [
      {
        agentId: "main",
        isDefault: true,
        heartbeat: {
          enabled: true,
          every: "30m",
        },
        sessions: {
          count: 4,
          recent: [{ updatedAt: 1773207805170 }],
        },
      },
      {
        agentId: "dashan",
        isDefault: false,
        heartbeat: {
          enabled: false,
          every: "disabled",
        },
        sessions: {
          count: 6,
          recent: [{ updatedAt: 1773285005134 }],
        },
      },
    ],
    channels: {
      telegram: {
        accounts: {
          default: {
            configured: true,
            running: false,
            accountId: "default",
            probe: {
              bot: {
                username: "main-bot",
              },
            },
          },
          dashan: {
            configured: true,
            running: false,
            accountId: "dashan",
            probe: {
              bot: {
                username: "dashan-bot",
              },
            },
          },
        },
      },
    },
  };

  it("maps default channel accounts back to the default agent", () => {
    expect(getAgentRuntimeSummary(health, "main", true)).toEqual({
      heartbeatEnabled: true,
      heartbeatEvery: "30m",
      sessionCount: 4,
      lastActivityAtMs: 1773207805170,
      linkedChannels: [
        {
          channel: "telegram",
          accountId: "default",
          running: false,
          configured: true,
          botUsername: "main-bot",
        },
      ],
    });
  });

  it("maps named channel accounts to matching agents", () => {
    expect(getAgentRuntimeSummary(health, "dashan", false)).toEqual({
      heartbeatEnabled: false,
      heartbeatEvery: null,
      sessionCount: 6,
      lastActivityAtMs: 1773285005134,
      linkedChannels: [
        {
          channel: "telegram",
          accountId: "dashan",
          running: false,
          configured: true,
          botUsername: "dashan-bot",
        },
      ],
    });
  });
});
