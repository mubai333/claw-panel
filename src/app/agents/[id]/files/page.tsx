import { AgentFilesView } from "@/components/agents/agent-files-view";

export default async function AgentFilesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AgentFilesView agentId={id} />;
}
