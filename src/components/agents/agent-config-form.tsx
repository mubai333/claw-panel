"use client";

import Link from "next/link";
import { startTransition, useEffect, useState } from "react";

import type { AgentDetail, DefaultPolicyWorkspace } from "@/lib/openclaw/types";

type AgentDetailResponse = {
  detail?: AgentDetail;
  error?: string;
};

type DefaultPolicyResponse = {
  workspace?: DefaultPolicyWorkspace;
  error?: string;
};

export function AgentConfigForm({ agentId }: { agentId: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detail, setDetail] = useState<AgentDetail | null>(null);
  const [defaultWorkspace, setDefaultWorkspace] =
    useState<DefaultPolicyWorkspace | null>(null);
  const [form, setForm] = useState({
    name: "",
    workspace: "",
    model: "",
  });
  const [initialForm, setInitialForm] = useState({
    name: "",
    workspace: "",
    model: "",
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setNotice(null);
      try {
        const [detailResponse, defaultsResponse] = await Promise.all([
          fetch(`/api/openclaw/agents/${agentId}`, {
            cache: "no-store",
          }),
          fetch("/api/openclaw/models/defaults", {
            cache: "no-store",
          }),
        ]);
        const detailPayload = (await detailResponse.json()) as AgentDetailResponse;
        const defaultsPayload =
          (await defaultsResponse.json()) as DefaultPolicyResponse;

        if (!detailResponse.ok || !detailPayload.detail) {
          throw new Error(detailPayload.error ?? "Failed to load config.");
        }
        if (!defaultsResponse.ok || !defaultsPayload.workspace) {
          throw new Error(
            defaultsPayload.error ?? "Failed to load available model options.",
          );
        }
        if (!cancelled) {
          const nextForm = {
            name: detailPayload.detail.config.name ?? "",
            workspace: detailPayload.detail.config.workspaceIsOverride
              ? (detailPayload.detail.config.workspace ?? "")
              : "",
            model: detailPayload.detail.config.modelIsOverride
              ? (detailPayload.detail.config.model ?? "")
              : "",
          };
          setDetail(detailPayload.detail);
          setDefaultWorkspace(defaultsPayload.workspace);
          setForm(nextForm);
          setInitialForm(nextForm);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load config.",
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
  }, [agentId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/openclaw/agents/${agentId}/config`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });
      const payload = (await response.json()) as AgentDetailResponse;
      if (!response.ok || !payload.detail) {
        throw new Error(payload.error ?? "Failed to save config.");
      }
      const detail = payload.detail;

      startTransition(() => {
        const nextForm = {
          name: detail.config.name ?? "",
          workspace: detail.config.workspaceIsOverride
            ? (detail.config.workspace ?? "")
            : "",
          model: detail.config.modelIsOverride
            ? (detail.config.model ?? "")
            : "",
        };
        setDetail(detail);
        setForm(nextForm);
        setInitialForm(nextForm);
        setNotice("Config saved.");
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save config.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
        Loading config...
      </div>
    );
  }

  const dirty =
    form.name !== initialForm.name ||
    form.workspace !== initialForm.workspace ||
    form.model !== initialForm.model;

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
              Config
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Edit core agent settings
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-slate-600">
              V1 deliberately keeps this page narrow. It only edits
              high-frequency agent fields and leaves advanced runtime concerns
              to later work.
            </p>
          </div>
          <Link
            href={`/agents/${agentId}`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Back to overview
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-6 grid gap-4 rounded-[24px] border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Agent ID
            </div>
            <div className="mt-2 text-sm font-medium text-slate-900">
              {detail?.config.id ?? agentId}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Identity
            </div>
            <div className="mt-2 text-sm font-medium text-slate-900">
              {detail?.identity?.name ?? "Managed in IDENTITY.md"}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Current runtime label
            </div>
            <div className="mt-2 text-sm font-medium text-slate-900">
              {detail?.agent.name ?? agentId}
            </div>
          </div>
        </div>

        <div className="grid gap-5">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-slate-700">
              Config display name override
            </span>
            <input
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
              placeholder={detail?.agent.name ?? agentId}
            />
            <span className="text-xs text-slate-500">
              Leave blank to remove `agents.list[].name` and fall back to the
              agent id in config-driven UI.
            </span>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium text-slate-700">
              Workspace override
            </span>
            <input
              value={form.workspace}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  workspace: event.target.value,
                }))
              }
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
              placeholder={detail?.config.workspace ?? ""}
            />
            <span className="text-xs text-slate-500">
              Leave blank to inherit `agents.defaults.workspace`. Current
              effective workspace:{" "}
              {detail?.config.workspace ?? "not configured"}.
            </span>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium text-slate-700">
              Model override
            </span>
            <select
              value={form.model}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  model: event.target.value,
                }))
              }
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
            >
              <option value="">
                {defaultWorkspace?.primary
                  ? `Use global default (${defaultWorkspace.primary})`
                  : "Use global default"}
              </option>
              {defaultWorkspace?.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label} ({option.providerId})
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">
              Leave blank to inherit the global default model. Current effective
              model: {detail?.config.model ?? "not configured"}.
            </span>
          </label>
        </div>

        {error ? (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Link
            href={`/agents/${agentId}`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || !dirty}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save config"}
          </button>
        </div>
      </form>
    </section>
  );
}
