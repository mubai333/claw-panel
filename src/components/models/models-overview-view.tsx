"use client";

import { useEffect, useState } from "react";

import type { ModelsOverview } from "@/lib/openclaw/types";

type ModelsResponse = {
  mode: "mock" | "gateway";
  overview: ModelsOverview;
  error?: string;
};

function getAgentSourceLabel(
  source: ModelsOverview["agents"][number]["source"],
) {
  if (source === "override") {
    return "Override";
  }
  if (source === "default") {
    return "Default";
  }
  return "Unset";
}

export function ModelsOverviewView() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<ModelsOverview | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/openclaw/models", {
          cache: "no-store",
        });
        const payload = (await response.json()) as ModelsResponse;

        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to load models overview.");
        }

        if (!cancelled) {
          setOverview(payload.overview);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load models overview.",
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
    <div className="space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
            Models Overview
          </p>
        </div>
      </section>

      {loading ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading model coverage...
        </div>
      ) : null}
      {error ? (
        <div className="rounded-[28px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      ) : null}

      {overview ? (
        <>
          <section className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
            <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-950">
                    Known model references
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {overview.pool.length} model
                    {overview.pool.length === 1 ? "" : "s"} currently visible in
                    defaults or active agent usage.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {overview.pool.map((model) => (
                  <div
                    key={model.id}
                    className="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-950">
                          {model.label}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {model.id}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700">
                          {model.providerId}
                        </span>
                        {model.isDefaultPrimary ? (
                          <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white">
                            primary default
                          </span>
                        ) : null}
                        {model.isDefaultFallback ? (
                          <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-800">
                            fallback default
                          </span>
                        ) : null}
                        {model.source === "inferred" ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                            inferred
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 text-xs text-slate-600">
                      Used by{" "}
                      <span className="font-semibold text-slate-900">
                        {model.usedByAgents.length}
                      </span>{" "}
                      agent{model.usedByAgents.length === 1 ? "" : "s"}
                      {model.usedByAgents.length > 0
                        ? `: ${model.usedByAgents.join(", ")}`
                        : "."}
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-950">
                Global default
              </h2>
              <dl className="mt-5 space-y-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Primary
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-slate-900">
                    {overview.defaults.primary ?? "Not configured"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Fallbacks
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-slate-900">
                    {overview.defaults.fallbacks.length > 0
                      ? overview.defaults.fallbacks.join(", ")
                      : "No fallback models configured"}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-600">
                Per-agent model selection now lives under each agent&apos;s
                config page. This screen stays focused on global visibility.
              </div>
            </article>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-950">
                Provider coverage
              </h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {overview.providers.map((provider) => (
                  <div
                    key={provider.id}
                    className="rounded-2xl bg-slate-50 p-4"
                  >
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Provider
                    </div>
                    <div className="mt-2 text-base font-semibold text-slate-900">
                      {provider.id}
                    </div>
                    <div className="mt-3 text-sm text-slate-600">
                      {provider.modelCount} pooled model
                      {provider.modelCount === 1 ? "" : "s"}
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-950">
                Agent assignment coverage
              </h2>
              <div className="mt-5 space-y-3">
                {overview.agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-950">
                          {agent.name}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {agent.id}
                        </div>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700">
                        {getAgentSourceLabel(agent.source)}
                      </span>
                    </div>
                    <div className="mt-3 text-sm text-slate-700">
                      {agent.effectiveModel ?? "No model configured"}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}
