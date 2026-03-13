import { describe, expect, it } from "vitest";

import {
  AGENT_DETAIL_TABS,
  AGENTS_SECTION_ITEMS,
  findPrimaryNavItem,
  getAgentDetailHref,
  getInitialNavSectionOpenState,
  getNextNavSectionOpenState,
  getPersistedNavSectionOpenState,
  getPrimaryNavLabel,
  getPrimaryNavSections,
  getShellBreadcrumb,
  MODELS_SECTION_ITEMS,
  matchesNavPath,
  PRIMARY_NAV_ITEMS,
  syncNavSectionOpenState,
} from "./navigation";

describe("panel navigation model", () => {
  it("keeps product domains in primary navigation", () => {
    expect(
      PRIMARY_NAV_ITEMS.map((item) => ({
        href: item.href,
        status: item.status,
      })),
    ).toEqual([
      { href: "/agents", status: "active" },
      { href: "/models", status: "active" },
      { href: "/skills", status: "planned" },
      { href: "/channels", status: "planned" },
      { href: "/automation", status: "planned" },
      { href: "/settings", status: "planned" },
    ]);
  });

  it("keeps agent section items separate from agent detail tabs", () => {
    expect(AGENTS_SECTION_ITEMS.map((item) => item.label)).toEqual([
      "Agent List",
      "Create Agent",
    ]);
    expect(AGENT_DETAIL_TABS.map((item) => item.label)).toEqual([
      "Overview",
      "Config",
      "Files",
      "Skills",
      "Automation",
    ]);
    expect(AGENTS_SECTION_ITEMS.some((item) => item.label === "Files")).toBe(
      false,
    );
  });

  it("marks unimplemented work areas as planned instead of pretending routes exist", () => {
    expect(MODELS_SECTION_ITEMS).toEqual([
      expect.objectContaining({ label: "Overview", status: "active" }),
      expect.objectContaining({ label: "Provider Setup", status: "active" }),
      expect.objectContaining({ label: "Global Default", status: "active" }),
    ]);
  });

  it("builds concrete hrefs for agent detail tabs", () => {
    expect(getAgentDetailHref("ops", "overview")).toBe("/agents/ops");
    expect(getAgentDetailHref("ops", "config")).toBe("/agents/ops/config");
    expect(getAgentDetailHref("ops", "files")).toBe("/agents/ops/files");
  });

  it("matches active navigation paths for nested routes", () => {
    expect(matchesNavPath("/agents", "/agents")).toBe(true);
    expect(matchesNavPath("/agents/ops/config", "/agents")).toBe(true);
    expect(matchesNavPath("/models/providers", "/models")).toBe(true);
    expect(matchesNavPath("/models-v2", "/models")).toBe(false);
  });

  it("finds the active primary domain from the current pathname", () => {
    expect(findPrimaryNavItem("/agents/ops/files")?.label).toBe("Agents");
    expect(findPrimaryNavItem("/models/defaults")?.label).toBe("Models");
    expect(findPrimaryNavItem("/unknown")).toBeNull();
  });

  it("resolves a readable primary label for shell headers", () => {
    expect(getPrimaryNavLabel("/agents/ops/files")).toBe("Agents");
    expect(getPrimaryNavLabel("/models/providers")).toBe("Models");
    expect(getPrimaryNavLabel("/unknown")).toBe("OpenClaw Panel");
  });

  it("attaches section items under active primary sidebar groups", () => {
    expect(
      getPrimaryNavSections().map((section) => ({
        label: section.label,
        childLabels: section.items?.map((item) => item.label) ?? [],
      })),
    ).toEqual([
      { label: "Agents", childLabels: ["Agent List", "Create Agent"] },
      {
        label: "Models",
        childLabels: ["Overview", "Provider Setup", "Global Default"],
      },
      { label: "Skills", childLabels: [] },
      { label: "Channels", childLabels: [] },
      { label: "Automation", childLabels: [] },
      { label: "Settings", childLabels: [] },
    ]);
  });

  it("resolves shell breadcrumbs from the matching primary and section items", () => {
    expect(getShellBreadcrumb("/models/providers")).toEqual({
      primary: expect.objectContaining({ href: "/models", label: "Models" }),
      secondary: expect.objectContaining({
        href: "/models/providers",
        label: "Provider Setup",
      }),
    });
  });

  it("prefers the most specific section match for nested routes", () => {
    expect(getShellBreadcrumb("/agents/ops/config")).toEqual({
      primary: expect.objectContaining({ href: "/agents", label: "Agents" }),
      secondary: expect.objectContaining({
        href: "/agents",
        label: "Agent List",
      }),
    });
  });

  it("opens only the active section by default", () => {
    expect(
      getInitialNavSectionOpenState(getPrimaryNavSections(), "/models"),
    ).toEqual({
      "/agents": false,
      "/models": true,
    });
  });

  it("keeps other sections untouched when toggling one section", () => {
    expect(
      getNextNavSectionOpenState(
        {
          "/agents": true,
          "/models": false,
        },
        "/models",
      ),
    ).toEqual({
      "/agents": true,
      "/models": true,
    });
  });

  it("opens the current active section without collapsing the others", () => {
    expect(
      syncNavSectionOpenState(
        {
          "/agents": true,
          "/models": false,
        },
        getPrimaryNavSections(),
        "/models/providers",
      ),
    ).toEqual({
      "/agents": true,
      "/models": true,
    });
  });

  it("rehydrates saved open sections across layout remounts", () => {
    expect(
      getPersistedNavSectionOpenState(getPrimaryNavSections(), "/models", {
        "/agents": true,
        "/models": false,
        "/unknown": true,
      }),
    ).toEqual({
      "/agents": true,
      "/models": true,
    });
  });
});
