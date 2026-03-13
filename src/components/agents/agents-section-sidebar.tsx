"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { AGENTS_SECTION_ITEMS } from "@/lib/panel/navigation";
import type { AgentListItem } from "@/lib/openclaw/types";

type AgentsResponse = {
  agents: AgentListItem[];
  error?: string;
};

export function AgentsSectionSidebar() {
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentListItem[]>([]);
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    let cancelled = false;

    async function loadAgents() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/openclaw/agents", {
          cache: "no-store",
        });
        const payload = (await response.json()) as AgentsResponse;

        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to load agents.");
        }
        if (!cancelled) {
          setAgents(payload.agents);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load agents.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadAgents();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredAgents = useMemo(() => {
    const needle = deferredSearch.trim().toLowerCase();
    if (!needle) {
      return agents;
    }

    return agents.filter((agent) =>
      [agent.id, agent.name, agent.model ?? "", agent.workspace ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [agents, deferredSearch]);

  return (
    <div className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Agents
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            This column is the `Agents` section layer only: work area switching
            and object selection.
          </p>
        </div>

        <div className="space-y-2">
          {AGENTS_SECTION_ITEMS.map((item) => {
            const active =
              item.status === "active" &&
              (pathname === item.href || pathname.startsWith(`${item.href}/`));

            if (item.status === "planned") {
              return (
                <div
                  key={item.href}
                  className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                >
                  <div className="font-medium text-slate-700">{item.label}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {item.description}
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-2xl border px-4 py-3 text-sm transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <div className="font-medium">{item.label}</div>
                <div
                  className={`mt-1 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                >
                  {item.description}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
          Search agents
        </span>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Find an agent"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
        />
      </label>

      <section className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Managed agents
        </div>
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
            Loading agents...
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        <div className="space-y-2">
          {filteredAgents.map((agent) => {
            const active =
              pathname === `/agents/${agent.id}` ||
              pathname.startsWith(`/agents/${agent.id}/`);
            return (
              <Link
                key={agent.id}
                href={`/agents/${agent.id}`}
                className={`block rounded-2xl border px-4 py-3 transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {agent.name}
                    </div>
                    <div
                      className={`truncate text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                    >
                      {agent.id}
                    </div>
                  </div>
                  {agent.isDefault ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        active
                          ? "bg-white/10 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      default
                    </span>
                  ) : null}
                </div>
                <div
                  className={`mt-3 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                >
                  <div>{agent.model ?? "No model configured"}</div>
                  <div className="truncate">
                    {agent.workspace ?? "No workspace"}
                  </div>
                </div>
              </Link>
            );
          })}
          {!loading && !error && filteredAgents.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
              No agents match the current filter.
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
