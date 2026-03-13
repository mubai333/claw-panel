import type { ReactNode } from "react";

import { AppShell } from "@/components/panel/app-shell";

export function AgentsShell({ children }: { children: ReactNode }) {
  return (
    <AppShell
      title="Agents"
      description="Manage agent objects as a primary task domain. Agent list and object selection stay in the section layer, while `Overview / Config / Files` belong to the selected agent detail."
    >
      {children}
    </AppShell>
  );
}
