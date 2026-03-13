export type NavStatus = "active" | "planned";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  status: NavStatus;
};

export type NavSection = NavItem & {
  items?: NavItem[];
};

export type NavSectionOpenState = Record<string, boolean>;

export type AgentDetailTabKey =
  | "overview"
  | "config"
  | "files"
  | "skills"
  | "automation";

export type AgentDetailTab = {
  key: AgentDetailTabKey;
  label: string;
  description: string;
  status: NavStatus;
};

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    href: "/agents",
    label: "Agents",
    description: "Object management and per-agent workflows.",
    status: "active",
  },
  {
    href: "/models",
    label: "Models",
    description: "Provider setup and global model defaults.",
    status: "active",
  },
  {
    href: "/skills",
    label: "Skills",
    description: "Skill library and agent capability binding.",
    status: "planned",
  },
  {
    href: "/channels",
    label: "Channels",
    description: "Channel setup, status, and account visibility.",
    status: "planned",
  },
  {
    href: "/automation",
    label: "Automation",
    description: "Jobs, schedules, and run history.",
    status: "planned",
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Panel defaults, common settings, and advanced tools.",
    status: "planned",
  },
];

export const AGENTS_SECTION_ITEMS: NavItem[] = [
  {
    href: "/agents",
    label: "Agent List",
    description: "Browse and select the managed agents.",
    status: "active",
  },
  {
    href: "/agents/new",
    label: "Create Agent",
    description: "Planned guided flow for new agent creation.",
    status: "planned",
  },
];

export const MODELS_SECTION_ITEMS: NavItem[] = [
  {
    href: "/models",
    label: "Overview",
    description: "Current defaults, provider coverage, and agent usage.",
    status: "active",
  },
  {
    href: "/models/providers",
    label: "Provider Setup",
    description: "Configure model providers with form-first flows.",
    status: "active",
  },
  {
    href: "/models/defaults",
    label: "Global Default",
    description: "Select the default model inherited by agents.",
    status: "active",
  },
];

export const AGENT_DETAIL_TABS: AgentDetailTab[] = [
  {
    key: "overview",
    label: "Overview",
    description: "Identity, runtime summary, and quick actions.",
    status: "active",
  },
  {
    key: "config",
    label: "Config",
    description: "Core config overrides and inheritance visibility.",
    status: "active",
  },
  {
    key: "files",
    label: "Files",
    description: "Core workspace files managed by the panel.",
    status: "active",
  },
  {
    key: "skills",
    label: "Skills",
    description: "Planned agent-scoped skill binding and review.",
    status: "planned",
  },
  {
    key: "automation",
    label: "Automation",
    description: "Planned agent-scoped automation binding.",
    status: "planned",
  },
];

export function matchesNavPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findPrimaryNavItem(pathname: string) {
  return (
    PRIMARY_NAV_ITEMS.find(
      (item) => item.status === "active" && matchesNavPath(pathname, item.href),
    ) ?? null
  );
}

function findBestNavMatch<T extends NavItem>(pathname: string, items: T[]) {
  return (
    items
      .filter((item) => matchesNavPath(pathname, item.href))
      .sort((left, right) => right.href.length - left.href.length)[0] ?? null
  );
}

export function getPrimaryNavLabel(pathname: string) {
  return findPrimaryNavItem(pathname)?.label ?? "OpenClaw Panel";
}

export function getPrimaryNavSections(): NavSection[] {
  return PRIMARY_NAV_ITEMS.map((item) => {
    if (item.href === "/agents") {
      return { ...item, items: AGENTS_SECTION_ITEMS };
    }
    if (item.href === "/models") {
      return { ...item, items: MODELS_SECTION_ITEMS };
    }
    return item;
  });
}

export function getInitialNavSectionOpenState(
  sections: NavSection[],
  pathname: string,
) {
  return sections.reduce<NavSectionOpenState>((state, section) => {
    if (!section.items?.length) {
      return state;
    }

    state[section.href] =
      section.status === "active" && matchesNavPath(pathname, section.href);
    return state;
  }, {});
}

export function getNextNavSectionOpenState(
  currentState: NavSectionOpenState,
  href: string,
) {
  return {
    ...currentState,
    [href]: !currentState[href],
  };
}

export function getPersistedNavSectionOpenState(
  sections: NavSection[],
  pathname: string,
  storedState: Record<string, unknown> | null | undefined,
) {
  const filteredState = sections.reduce<NavSectionOpenState>(
    (state, section) => {
      if (
        !section.items?.length ||
        typeof storedState?.[section.href] !== "boolean"
      ) {
        return state;
      }

      state[section.href] = storedState[section.href] as boolean;
      return state;
    },
    {},
  );

  return syncNavSectionOpenState(filteredState, sections, pathname);
}

export function syncNavSectionOpenState(
  currentState: NavSectionOpenState,
  sections: NavSection[],
  pathname: string,
) {
  const nextState = { ...currentState };

  for (const section of sections) {
    if (!section.items?.length || section.status !== "active") {
      continue;
    }

    nextState[section.href] =
      (section.href in nextState ? nextState[section.href] : false) ||
      matchesNavPath(pathname, section.href);
  }

  return nextState;
}

export function getShellBreadcrumb(pathname: string) {
  const primary = findPrimaryNavItem(pathname);
  const section = primary
    ? getPrimaryNavSections().find((item) => item.href === primary.href)
    : null;

  return {
    primary,
    secondary: section?.items
      ? findBestNavMatch(pathname, section.items)
      : null,
  };
}

export function getAgentDetailHref(agentId: string, key: AgentDetailTabKey) {
  if (key === "overview") {
    return `/agents/${agentId}`;
  }

  return `/agents/${agentId}/${key}`;
}
