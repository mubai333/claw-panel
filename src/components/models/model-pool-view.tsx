"use client";

import { startTransition, useEffect, useMemo, useState } from "react";

import type { ModelPoolWorkspace } from "@/lib/openclaw/types";

type ModelPoolResponse = {
  workspace?: ModelPoolWorkspace;
  error?: string;
};

export function ModelPoolView() {
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<ModelPoolWorkspace | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/openclaw/models/pool", {
          cache: "no-store",
        });
        const payload = (await response.json()) as ModelPoolResponse;
        if (!response.ok || !payload.workspace) {
          throw new Error(payload.error ?? "Failed to load model pool.");
        }

        const nextWorkspace = payload.workspace;
        if (!cancelled) {
          setWorkspace(nextWorkspace);
          setSelectedProviderId(
            (current) => current ?? nextWorkspace.providers[0]?.id ?? null,
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load model pool.",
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

  const selectedProvider = useMemo(
    () =>
      workspace?.providers.find((provider) => provider.id === selectedProviderId) ??
      workspace?.providers[0] ??
      null,
    [workspace, selectedProviderId],
  );

  async function handleToggle(modelId: string, selected: boolean) {
    setSavingId(modelId);
    setError(null);

    try {
      const response = await fetch("/api/openclaw/models/pool", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          modelId,
          selected,
        }),
      });
      const payload = (await response.json()) as ModelPoolResponse;
      if (!response.ok || !payload.workspace) {
        throw new Error(payload.error ?? "Failed to update model pool.");
      }

      const nextWorkspace = payload.workspace;
      startTransition(() => {
        setWorkspace(nextWorkspace);
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to update model pool.",
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
          Models / Model Pool
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Choose the shared model pool
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Select which official models are available to panel-managed selection
          flows. This first version keeps the interaction tight: choose a provider,
          then add or remove candidate models from the shared pool.
        </p>
      </section>

      {loading ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading model pool...
        </div>
      ) : null}
      {error ? (
        <div className="rounded-[28px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      ) : null}

      {workspace ? (
        <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
          <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-950">
                  Providers
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {workspace.selectedCount} model
                  {workspace.selectedCount === 1 ? "" : "s"} selected across the
                  shared pool.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {workspace.providers.map((provider) => {
                const active = provider.id === selectedProvider?.id;
                const selectedCount = provider.candidates.filter(
                  (candidate) => candidate.selected,
                ).length;

                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => setSelectedProviderId(provider.id)}
                    className={`block w-full rounded-2xl border px-4 py-3 text-left transition ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium">{provider.name}</div>
                        <div
                          className={`mt-1 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                        >
                          {provider.id}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          active
                            ? "bg-white/10 text-white"
                            : provider.configured
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {provider.configured ? "configured" : "incomplete"}
                      </span>
                    </div>
                    <div
                      className={`mt-3 text-xs ${active ? "text-slate-300" : "text-slate-600"}`}
                    >
                      {selectedCount} selected / {provider.candidates.length} candidates
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            {selectedProvider ? (
              <>
                <div>
                  <h3 className="text-xl font-semibold text-slate-950">
                    {selectedProvider.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Add or remove the official model candidates exposed to the
                    panel-managed pool for this provider.
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  {selectedProvider.candidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-950">
                          {candidate.label}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {candidate.id}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={savingId === candidate.id}
                        onClick={() =>
                          handleToggle(candidate.id, !candidate.selected)
                        }
                        className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                          candidate.selected
                            ? "bg-slate-900 text-white hover:bg-slate-700"
                            : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        } disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-white`}
                      >
                        {savingId === candidate.id
                          ? "Saving..."
                          : candidate.selected
                            ? "Remove from pool"
                            : "Add to pool"}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-500">
                No provider candidates are available yet.
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
