import type { AgentFileSummary } from "./types";

export const CORE_AGENT_FILE_ORDER = [
  "AGENTS.md",
  "IDENTITY.md",
  "SOUL.md",
  "USER.md",
  "MEMORY.md",
  "TOOLS.md",
] as const;

const CORE_AGENT_FILE_SET = new Set<string>(CORE_AGENT_FILE_ORDER);

const FILE_DESCRIPTIONS: Record<string, string> = {
  "AGENTS.md": "Workspace rules and session startup guidance.",
  "IDENTITY.md": "Visible identity, name, emoji, and avatar traits.",
  "SOUL.md": "Personality and behavioral tone for the agent.",
  "USER.md": "Who the agent is helping and how to work with them.",
  "MEMORY.md": "Long-term memory and durable context.",
  "TOOLS.md": "Tooling notes, external systems, and operator hints.",
};

export function sortAndFilterAgentFiles(files: AgentFileSummary[]) {
  const byName = new Map(files.map((file) => [file.name, file] as const));

  return CORE_AGENT_FILE_ORDER.flatMap((name) => {
    const file = byName.get(name);
    return file && CORE_AGENT_FILE_SET.has(file.name) ? [file] : [];
  });
}

export function getAgentFileDescription(fileName: string) {
  return FILE_DESCRIPTIONS[fileName] ?? "Core workspace file.";
}

export function getAgentFileSidebarMeta(file: AgentFileSummary) {
  if (file.missing) {
    return "Not created yet";
  }
  return `${file.size ?? 0} bytes`;
}

export function getAgentFileEditorHint(file: AgentFileSummary) {
  if (file.missing) {
    return "This file does not exist yet. Add content and save to create it in the agent workspace.";
  }
  return "Edits here are written directly back to the agent workspace file.";
}

export function canSwitchAgentFile(params: {
  dirty: boolean;
  nextFileName: string | null;
}) {
  if (!params.nextFileName) {
    return false;
  }
  return !params.dirty;
}
