"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatOpenClawModeLabel } from "@/lib/openclaw/presentation";
import type { AgentListItem } from "@/lib/openclaw/types";

type AgentsResponse = {
  mode: "mock" | "gateway";
  agents: AgentListItem[];
  error?: string;
};

export function AgentsListView() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"mock" | "gateway" | null>(null);
  const [agents, setAgents] = useState<AgentListItem[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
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

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] border border-slate-200 bg-white/90 p-6 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
              Agents V1
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Agent operations, without the Control UI sprawl
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              This view stays focused on the four confirmed jobs: browse agents,
              inspect an overview, edit high-frequency config, and manage core
              workspace files.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Data mode:{" "}
            <span className="font-semibold text-slate-900">
              {formatOpenClawModeLabel(mode, loading)}
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading agent cards...
        </div>
      ) : null}
      {error ? (
        <div className="rounded-[28px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        {agents.map((agent) => (
          <article
            key={agent.id}
            className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-lg font-semibold text-slate-950">
                  {agent.name}
                </div>
                <div className="mt-1 text-sm text-slate-500">{agent.id}</div>
              </div>
              {agent.isDefault ? (
                <span className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                  default
                </span>
              ) : null}
            </div>
            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Model
                </dt>
                <dd className="mt-2 text-sm font-medium text-slate-800">
                  {agent.model ?? "No model configured"}
                </dd>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Workspace
                </dt>
                <dd className="mt-2 truncate text-sm font-medium text-slate-800">
                  {agent.workspace ?? "No workspace configured"}
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/agents/${agent.id}`}
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
              >
                Open overview
              </Link>
              <Link
                href={`/agents/${agent.id}/config`}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Edit config
              </Link>
              <Link
                href={`/agents/${agent.id}/files`}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Open files
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
