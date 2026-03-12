"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { formatOpenClawModeLabel } from "@/lib/openclaw/presentation";
import type { AgentListItem } from "@/lib/openclaw/types";

type AgentsResponse = {
  mode: "mock" | "gateway";
  agents: AgentListItem[];
};

export function AgentsSidebar() {
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"mock" | "gateway" | null>(null);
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
        const payload = (await response.json()) as AgentsResponse & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to load agents.");
        }
        if (!cancelled) {
          setAgents(payload.agents);
          setMode(payload.mode);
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
    <aside className="border-b border-slate-200 bg-white lg:min-h-screen lg:border-b-0 lg:border-r">
      <div className="space-y-4 p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                OpenClaw Panel
              </p>
              <h1 className="text-xl font-semibold text-slate-950">Agents</h1>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {formatOpenClawModeLabel(mode, loading)}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            V1 keeps the scope tight: list, overview, config, and core files.
          </p>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Search
          </span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find an agent"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none ring-0 transition focus:border-slate-300 focus:bg-white"
          />
        </label>

        <Link
          href="/agents"
          className={`block rounded-2xl border px-4 py-3 text-sm transition ${
            pathname === "/agents"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
          }`}
        >
          <div className="font-medium">All Agents</div>
          <div
            className={`mt-1 text-xs ${pathname === "/agents" ? "text-slate-300" : "text-slate-500"}`}
          >
            Browse agent entries and jump into detail views.
          </div>
        </Link>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Agent List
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
        </div>
      </div>
    </aside>
  );
}
