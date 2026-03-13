import type { ReactNode } from "react";

import { AgentDetailShell } from "@/components/agents/agent-detail-shell";

export default async function AgentDetailLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <AgentDetailShell agentId={id}>{children}</AgentDetailShell>;
}
