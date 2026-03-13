import type { ReactNode } from "react";

import { HoverHint } from "@/components/panel/hover-hint";

import { AgentDetailTabs } from "./agent-detail-tabs";

export function AgentDetailShell({
  agentId,
  children,
}: {
  agentId: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
            Agent Detail
          </p>
          <HoverHint>
            Switch between this agent&apos;s detail work areas here.
          </HoverHint>
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
          {agentId}
        </h2>

        <div className="mt-4">
          <AgentDetailTabs agentId={agentId} />
        </div>
      </section>

      {children}
    </div>
  );
}
