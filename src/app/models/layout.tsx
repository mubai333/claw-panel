import type { ReactNode } from "react";

import { AppShell } from "@/components/panel/app-shell";

export default function ModelsLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      title="Models"
      description="Treat model management as a peer top-level domain to Agents. Provider setup and a single global default live here; per-agent model selection stays in each agent's config."
    >
      {children}
    </AppShell>
  );
}
