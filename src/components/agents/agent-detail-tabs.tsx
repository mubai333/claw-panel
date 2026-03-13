"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AGENT_DETAIL_TABS, getAgentDetailHref } from "@/lib/panel/navigation";

export function AgentDetailTabs({ agentId }: { agentId: string }) {
  const pathname = usePathname();

  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Agent detail
      </div>
      <div className="flex flex-wrap gap-2">
        {AGENT_DETAIL_TABS.map((tab) => {
          const href = getAgentDetailHref(agentId, tab.key);
          const active = tab.status === "active" && pathname === href;

          if (tab.status === "planned") {
            return (
              <div
                key={tab.key}
                title={tab.description}
                className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              >
                <div className="font-medium text-slate-700">{tab.label}</div>
              </div>
            );
          }

          return (
            <Link
              key={tab.key}
              href={href}
              title={tab.description}
              className={`rounded-2xl border px-4 py-3 text-sm transition ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="font-medium">{tab.label}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
