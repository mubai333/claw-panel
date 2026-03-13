"use client";

import Link from "next/link";
import { startTransition, useEffect, useState } from "react";

import type { AssignmentWorkspace } from "@/lib/openclaw/types";

type AssignmentResponse = {
  workspace?: AssignmentWorkspace;
  error?: string;
};

export function AssignmentsView() {
  const [loading, setLoading] = useState(true);
  const [savingAgentId, setSavingAgentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<AssignmentWorkspace | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/openclaw/models/assignments", {
          cache: "no-store",
        });
        const payload = (await response.json()) as AssignmentResponse;
        if (!response.ok || !payload.workspace) {
          throw new Error(payload.error ?? "Failed to load assignments.");
        }

        if (!cancelled) {
          setWorkspace(payload.workspace);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load assignments.",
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

  async function handleChange(agentId: string, model: string) {
    setSavingAgentId(agentId);
    setError(null);

    try {
      const response = await fetch("/api/openclaw/models/assignments", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agentId,
          model: model || null,
        }),
      });
      const payload = (await response.json()) as AssignmentResponse;
      if (!response.ok || !payload.workspace) {
        throw new Error(payload.error ?? "Failed to save assignment.");
      }

      const nextWorkspace = payload.workspace;
      startTransition(() => {
        setWorkspace(nextWorkspace);
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save assignment.",
      );
    } finally {
      setSavingAgentId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
          Models / Assignment View
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Review agent model assignments
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Compare inheritance versus explicit overrides in one place. This keeps
          model assignment work in the Models domain while still linking back to
          agent detail when needed.
        </p>
      </section>

      {loading ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading assignment coverage...
        </div>
      ) : null}
      {error ? (
        <div className="rounded-[28px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      ) : null}

      {workspace ? (
        <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-3">Agent</th>
                  <th className="px-3">Configured</th>
                  <th className="px-3">Effective</th>
                  <th className="px-3">Assignment</th>
                  <th className="px-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {workspace.agents.map((agent) => (
                  <tr key={agent.id} className="rounded-3xl bg-slate-50 text-sm">
                    <td className="rounded-l-3xl px-3 py-4">
                      <div className="font-semibold text-slate-950">
                        {agent.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {agent.id}
                      </div>
                    </td>
                    <td className="px-3 py-4 text-slate-700">
                      {agent.configuredModel ?? "Uses global defaults"}
                    </td>
                    <td className="px-3 py-4 text-slate-700">
                      {agent.effectiveModel ?? "No effective model"}
                    </td>
                    <td className="px-3 py-4">
                      <select
                        value={agent.configuredModel ?? ""}
                        disabled={savingAgentId === agent.id}
                        onChange={(event) =>
                          handleChange(agent.id, event.target.value)
                        }
                        className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-slate-300"
                      >
                        <option value="">Use global defaults</option>
                        {workspace.options.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="rounded-r-3xl px-3 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            agent.usesDefault
                              ? "bg-slate-200 text-slate-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {agent.usesDefault ? "default" : "override"}
                        </span>
                        <Link
                          href={`/agents/${agent.id}/config`}
                          className="text-xs font-medium text-slate-700 underline underline-offset-4"
                        >
                          Open agent
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
