"use client";

import { startTransition, useEffect, useState } from "react";

import type { DefaultPolicyWorkspace } from "@/lib/openclaw/types";

type DefaultPolicyResponse = {
  workspace?: DefaultPolicyWorkspace;
  error?: string;
};

export function DefaultPolicyView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<DefaultPolicyWorkspace | null>(
    null,
  );
  const [primary, setPrimary] = useState<string>("");
  const [fallbacks, setFallbacks] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/openclaw/models/defaults", {
          cache: "no-store",
        });
        const payload = (await response.json()) as DefaultPolicyResponse;
        if (!response.ok || !payload.workspace) {
          throw new Error(payload.error ?? "Failed to load global default.");
        }

        const nextWorkspace = payload.workspace;
        if (!cancelled) {
          setWorkspace(nextWorkspace);
          setPrimary(nextWorkspace.primary ?? "");
          setFallbacks(nextWorkspace.fallbacks);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load global default.",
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

  const dirty =
    primary !== (workspace?.primary ?? "") ||
    JSON.stringify(fallbacks) !== JSON.stringify(workspace?.fallbacks ?? []);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/openclaw/models/defaults", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          primary: primary || null,
          fallbacks,
        }),
      });
      const payload = (await response.json()) as DefaultPolicyResponse;
      if (!response.ok || !payload.workspace) {
        throw new Error(payload.error ?? "Failed to save global default.");
      }

      const nextWorkspace = payload.workspace;
      startTransition(() => {
        setWorkspace(nextWorkspace);
        setPrimary(nextWorkspace.primary ?? "");
        setFallbacks(nextWorkspace.fallbacks);
        setNotice("Global default saved.");
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save global default.",
      );
    } finally {
      setSaving(false);
    }
  }

  function toggleFallback(modelId: string, checked: boolean) {
    setFallbacks((current) =>
      checked
        ? current.includes(modelId)
          ? current
          : [...current, modelId]
        : current.filter((entry) => entry !== modelId),
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
          Models / Global Default
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Set the global default model
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Choose the default model inherited by agents that do not set their
          own override. Optional fallback models can stay here for gateway-side
          recovery, but the main workflow is provider setup, global default,
          then per-agent selection.
        </p>
      </section>

      {loading ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading global default...
        </div>
      ) : null}
      {error ? (
        <div className="rounded-[28px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-[28px] border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-700 shadow-sm">
          {notice}
        </div>
      ) : null}

      {workspace ? (
        <form
          onSubmit={handleSave}
          className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]"
        >
          <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-semibold text-slate-950">
              Current default
            </h3>
            <dl className="mt-5 space-y-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Primary
                </dt>
                <dd className="mt-2 text-sm font-medium text-slate-900">
                  {workspace.primary ?? "Not configured"}
                </dd>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fallbacks
                </dt>
                <dd className="mt-2 text-sm font-medium text-slate-900">
                  {workspace.fallbacks.length > 0
                    ? workspace.fallbacks.join(", ")
                    : "No fallback models configured"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-semibold text-slate-950">
              Choose from configured providers
            </h3>
            <div className="mt-5 space-y-3">
              {workspace.options.map((option) => (
                <div
                  key={option.id}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-950">
                        {option.label}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {option.id}
                      </div>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      {option.providerId}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
                      <input
                        type="radio"
                        name="default-primary"
                        checked={primary === option.id}
                        onChange={() => setPrimary(option.id)}
                      />
                      <span>Use as global default</span>
                    </label>

                    <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={fallbacks.includes(option.id)}
                        onChange={(event) =>
                          toggleFallback(option.id, event.target.checked)
                        }
                      />
                      <span>Include as optional fallback</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || !dirty}
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {saving ? "Saving..." : "Save global default"}
              </button>
              <button
                type="button"
                disabled={saving || !dirty}
                onClick={() => {
                  setPrimary(workspace.primary ?? "");
                  setFallbacks(workspace.fallbacks);
                }}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
              >
                Reset
              </button>
            </div>
          </section>
        </form>
      ) : null}
    </div>
  );
}
