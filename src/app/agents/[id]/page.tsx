import { AgentOverviewView } from "@/components/agents/agent-overview-view";

export default async function AgentOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AgentOverviewView agentId={id} />;
}
