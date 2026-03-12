import type { AgentRuntimeSummary } from "./types";

function asObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function readLinkedChannels(
  channelsValue: unknown,
  agentId: string,
  isDefault: boolean,
) {
  const channels = asObject(channelsValue);
  if (!channels) {
    return [];
  }

  return Object.entries(channels).flatMap(([channel, channelValue]) => {
    const channelRecord = asObject(channelValue);
    const accounts = asObject(channelRecord?.accounts);
    if (!accounts) {
      return [];
    }

    return Object.entries(accounts).flatMap(([accountKey, accountValue]) => {
      const account = asObject(accountValue);
      if (!account) {
        return [];
      }

      const accountId =
        typeof account.accountId === "string" ? account.accountId : accountKey;
      const matchesAgent =
        accountId === agentId || (isDefault && accountId === "default");

      if (!matchesAgent) {
        return [];
      }

      const probe = asObject(account.probe);
      const bot = asObject(probe?.bot);

      return [
        {
          channel,
          accountId,
          configured: Boolean(account.configured),
          running: Boolean(account.running),
          botUsername: typeof bot?.username === "string" ? bot.username : null,
        },
      ];
    });
  });
}

export function getAgentRuntimeSummary(
  healthValue: unknown,
  agentId: string,
  isDefault: boolean,
): AgentRuntimeSummary {
  const health = asObject(healthValue);
  const agents = asArray(health?.agents);
  const agent = agents
    .map((entry) => asObject(entry))
    .find((entry) => entry?.agentId === agentId);

  const heartbeat = asObject(agent?.heartbeat);
  const sessions = asObject(agent?.sessions);
  const recent = asArray(sessions?.recent);
  const latestRecent = asObject(recent[0]);

  return {
    heartbeatEnabled:
      typeof heartbeat?.enabled === "boolean" ? heartbeat.enabled : null,
    heartbeatEvery:
      typeof heartbeat?.every === "string" && heartbeat.every !== "disabled"
        ? heartbeat.every
        : null,
    sessionCount: typeof sessions?.count === "number" ? sessions.count : null,
    lastActivityAtMs:
      typeof latestRecent?.updatedAt === "number"
        ? latestRecent.updatedAt
        : null,
    linkedChannels: readLinkedChannels(health?.channels, agentId, isDefault),
  };
}
