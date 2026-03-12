import { AgentConfigForm } from "@/components/agents/agent-config-form";

export default async function AgentConfigPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AgentConfigForm agentId={id} />;
}
