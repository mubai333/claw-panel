import { describe, expect, it } from "vitest";

import {
  CORE_AGENT_FILE_ORDER,
  canSwitchAgentFile,
  getAgentFileDescription,
  getAgentFileEditorHint,
  getAgentFileSidebarMeta,
  sortAndFilterAgentFiles,
} from "./files";

describe("sortAndFilterAgentFiles", () => {
  it("keeps only the curated core files in the requested order", () => {
    const result = sortAndFilterAgentFiles([
      { name: "TOOLS.md", path: "/tmp/TOOLS.md", missing: false },
      { name: "BOOTSTRAP.md", path: "/tmp/BOOTSTRAP.md", missing: false },
      { name: "IDENTITY.md", path: "/tmp/IDENTITY.md", missing: false },
      { name: "SOUL.md", path: "/tmp/SOUL.md", missing: false },
      { name: "MEMORY.md", path: "/tmp/MEMORY.md", missing: false },
      { name: "HEARTBEAT.md", path: "/tmp/HEARTBEAT.md", missing: false },
      { name: "AGENTS.md", path: "/tmp/AGENTS.md", missing: false },
      { name: "USER.md", path: "/tmp/USER.md", missing: false },
    ]);

    expect(result.map((file) => file.name)).toEqual(CORE_AGENT_FILE_ORDER);
  });
});

describe("getAgentFileDescription", () => {
  it("returns a user-facing description for each curated file", () => {
    expect(getAgentFileDescription("AGENTS.md").toLowerCase()).toContain(
      "workspace",
    );
    expect(getAgentFileDescription("IDENTITY.md").toLowerCase()).toContain(
      "identity",
    );
    expect(getAgentFileDescription("SOUL.md").toLowerCase()).toContain(
      "personality",
    );
    expect(getAgentFileDescription("USER.md").toLowerCase()).toContain(
      "helping",
    );
    expect(getAgentFileDescription("MEMORY.md").toLowerCase()).toContain(
      "memory",
    );
    expect(getAgentFileDescription("TOOLS.md").toLowerCase()).toContain("tool");
  });
});

describe("getAgentFileSidebarMeta", () => {
  it("uses a clear not-created label for missing files", () => {
    expect(
      getAgentFileSidebarMeta({
        name: "MEMORY.md",
        path: "/tmp/MEMORY.md",
        missing: true,
      }),
    ).toBe("Not created yet");
  });

  it("uses the file size for existing files", () => {
    expect(
      getAgentFileSidebarMeta({
        name: "AGENTS.md",
        path: "/tmp/AGENTS.md",
        missing: false,
        size: 128,
      }),
    ).toBe("128 bytes");
  });
});

describe("getAgentFileEditorHint", () => {
  it("explains that saving will create a missing file", () => {
    expect(
      getAgentFileEditorHint({
        name: "MEMORY.md",
        path: "/tmp/MEMORY.md",
        missing: true,
      }).toLowerCase(),
    ).toContain("create");
  });

  it("explains that existing files are written back to the workspace", () => {
    expect(
      getAgentFileEditorHint({
        name: "AGENTS.md",
        path: "/tmp/AGENTS.md",
        missing: false,
      }).toLowerCase(),
    ).toContain("workspace");
  });
});

describe("canSwitchAgentFile", () => {
  it("blocks switching when the current file has unsaved changes", () => {
    expect(canSwitchAgentFile({ dirty: true, nextFileName: "USER.md" })).toBe(
      false,
    );
  });

  it("allows switching when there are no unsaved changes", () => {
    expect(canSwitchAgentFile({ dirty: false, nextFileName: "USER.md" })).toBe(
      true,
    );
  });
});
