"use client";

import { startTransition, useEffect, useMemo, useState } from "react";

import type { OpenClawProviderSummary } from "@/lib/openclaw/types";

type ProvidersResponse = {
  providers?: OpenClawProviderSummary[];
  error?: string;
};

type ProviderResponse = {
  provider?: OpenClawProviderSummary;
  error?: string;
};

function getStatusLabel(status: OpenClawProviderSummary["status"]) {
  switch (status) {
    case "configured":
      return "Configured";
    case "incomplete":
      return "Incomplete";
    case "coming_soon":
      return "Coming soon";
    default:
      return "Not configured";
  }
}

function getStatusClasses(status: OpenClawProviderSummary["status"]) {
  switch (status) {
    case "configured":
      return "bg-emerald-100 text-emerald-800";
    case "incomplete":
      return "bg-amber-100 text-amber-800";
    case "coming_soon":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function getSupportLabel(level: OpenClawProviderSummary["supportLevel"]) {
  if (level === "full") {
    return "Full support";
  }
  if (level === "advanced") {
    return "Advanced";
  }
  return "Planned";
}

function getDisplayedBaseUrl(provider: OpenClawProviderSummary) {
  return provider.baseUrl ?? provider.defaultBaseUrl;
}

export function ProvidersSetupView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [providers, setProviders] = useState<OpenClawProviderSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    apiKey: "",
    baseUrl: "",
  });
  const [initialForm, setInitialForm] = useState({
    apiKey: "",
    baseUrl: "",
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/openclaw/providers", {
          cache: "no-store",
        });
        const payload = (await response.json()) as ProvidersResponse;

        if (!response.ok || !payload.providers) {
          throw new Error(payload.error ?? "Failed to load providers.");
        }

        const nextProviders = payload.providers;

        if (!cancelled) {
          setProviders(nextProviders);
          setSelectedId((current) => current ?? nextProviders[0]?.id ?? null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load providers.",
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

  const selectedProvider =
    providers.find((provider) => provider.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedProvider) {
      return;
    }

    const resolvedBaseUrl = getDisplayedBaseUrl(selectedProvider) ?? "";
    const nextForm = {
      apiKey: "",
      baseUrl: resolvedBaseUrl,
    };
    setForm(nextForm);
    setInitialForm(nextForm);
    setNotice(null);
    setError(null);
  }, [selectedProvider?.id, selectedProvider?.baseUrl, selectedProvider?.defaultBaseUrl]);

  const editable = selectedProvider?.supportLevel !== "planned";
  const dirty = form.apiKey !== initialForm.apiKey || form.baseUrl !== initialForm.baseUrl;

  const providerGroups = useMemo(
    () => ({
      ready: providers.filter((provider) => provider.supportLevel !== "planned"),
      planned: providers.filter((provider) => provider.supportLevel === "planned"),
    }),
    [providers],
  );

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProvider || !editable) {
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const body: Record<string, string> = {
        baseUrl: form.baseUrl,
      };
      if (form.apiKey.trim()) {
        body.apiKey = form.apiKey;
      }

      const response = await fetch(
        `/api/openclaw/providers/${encodeURIComponent(selectedProvider.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        },
      );
      const payload = (await response.json()) as ProviderResponse;

      if (!response.ok || !payload.provider) {
        throw new Error(payload.error ?? "Failed to save provider.");
      }

      const nextProvider = payload.provider;

      startTransition(() => {
        const resolvedBaseUrl = getDisplayedBaseUrl(nextProvider) ?? "";
        setProviders((current) =>
          current.map((provider) =>
            provider.id === nextProvider.id ? nextProvider : provider,
          ),
        );
        setForm({
          apiKey: "",
          baseUrl: resolvedBaseUrl,
        });
        setInitialForm({
          apiKey: "",
          baseUrl: resolvedBaseUrl,
        });
        setNotice(`${nextProvider.name} saved.`);
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save provider.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
          Models / Provider Setup
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Configure provider connections
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Keep provider setup in the `Models` domain. This page exposes a small,
          form-first editing flow for the providers that fit the panel style and
          keeps future providers visible without pretending they are ready.
        </p>
      </section>

      {loading ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading providers...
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

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-slate-950">
                Provider catalog
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Select a provider card to inspect or edit its connection
                details.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Editable now
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {providerGroups.ready.map((provider) => {
                  const active = provider.id === selectedId;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      onClick={() => setSelectedId(provider.id)}
                      className={`rounded-3xl border p-4 text-left transition ${
                        active
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold">
                            {provider.name}
                          </div>
                          <div
                            className={`mt-1 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                          >
                            {provider.id}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              active
                                ? "bg-white/10 text-white"
                                : getStatusClasses(provider.status)
                            }`}
                          >
                            {getStatusLabel(provider.status)}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              active
                                ? "bg-white/10 text-white"
                                : "bg-white text-slate-700"
                            }`}
                          >
                            {getSupportLabel(provider.supportLevel)}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`mt-4 text-xs ${active ? "text-slate-300" : "text-slate-600"}`}
                      >
                        API key: {provider.apiKeyConfigured ? "configured" : "missing"}
                        <br />
                        Base URL: {getDisplayedBaseUrl(provider) ?? "not set"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Visible but not ready
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {providerGroups.planned.map((provider) => (
                  <div
                    key={provider.id}
                    className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {provider.name}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {provider.id}
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                        Coming soon
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          {selectedProvider ? (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                  Selected Provider
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-slate-950">
                  {selectedProvider.name}
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {selectedProvider.supportLevel === "planned"
                    ? "This provider is visible in the catalog, but the panel does not expose a write flow for it yet."
                    : "Edit the minimal fields needed for a form-first provider setup flow."}
                </p>
              </div>

              {editable ? (
                <form onSubmit={handleSave} className="mt-6 space-y-5">
                  <div className="grid gap-4 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Current status
                      </div>
                      <div className="mt-2 text-sm font-medium text-slate-900">
                        {getStatusLabel(selectedProvider.status)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        API key
                      </div>
                      <div className="mt-2 text-sm font-medium text-slate-900">
                        {selectedProvider.apiKeyConfigured
                          ? "Configured"
                          : "Not configured"}
                      </div>
                    </div>
                  </div>

                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-slate-700">
                      API key
                    </span>
                    <input
                      type="password"
                      value={form.apiKey}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          apiKey: event.target.value,
                        }))
                      }
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                      placeholder={
                        selectedProvider.apiKeyConfigured
                          ? "Leave blank to keep hidden state"
                          : "Enter provider API key"
                      }
                    />
                    <span className="text-xs text-slate-500">
                      Leave blank to keep the current hidden key state. This
                      minimal flow only replaces a key when you enter a new one.
                    </span>
                  </label>

                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-slate-700">
                      Base URL
                    </span>
                    <input
                      value={form.baseUrl}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          baseUrl: event.target.value,
                        }))
                      }
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                      placeholder="https://api.example.com"
                    />
                    <span className="text-xs text-slate-500">
                      {selectedProvider.defaultBaseUrl
                        ? `OpenClaw default: ${selectedProvider.defaultBaseUrl}. Leave blank to remove the explicit override and fall back to that default.`
                        : "Leave blank to remove the explicit base URL override."}
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={saving || !dirty}
                      className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {saving ? "Saving..." : "Save provider"}
                    </button>
                    <button
                      type="button"
                      disabled={saving || !dirty}
                      onClick={() => setForm(initialForm)}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  Planned catalog visibility is useful, but write support stays
                  off until the provider can fit the panel's form-first workflow.
                </div>
              )}
            </>
          ) : (
            <div className="text-sm text-slate-500">No provider selected.</div>
          )}
        </section>
      </div>
    </div>
  );
}
