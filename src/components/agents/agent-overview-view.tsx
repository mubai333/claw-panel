"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { sortAndFilterAgentFiles } from "@/lib/openclaw/files";
import type { AgentDetail } from "@/lib/openclaw/types";

type AgentDetailResponse = {
  detail?: AgentDetail;
  error?: string;
};

function formatLastActivity(value: number | null) {
  if (!value) {
    return "No recent activity";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function AgentOverviewView({ agentId }: { agentId: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AgentDetail | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/openclaw/agents/${agentId}`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as AgentDetailResponse;
        if (!response.ok || !payload.detail) {
          throw new Error(payload.error ?? "Failed to load agent detail.");
        }
        if (!cancelled) {
          setDetail(payload.detail);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load agent detail.",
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

  if (loading) {
    return (
      <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
        Loading overview...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="rounded-[28px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
        {error ?? "Agent detail is unavailable."}
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
              Overview
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              {detail.agent.name}
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Use this page to understand the agent before making changes.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href={`/agents/${agentId}/config`}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            >
              Edit config
            </Link>
            <Link
              href={`/agents/${agentId}/files`}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Open files
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Identity
          </h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Display name
              </dt>
              <dd className="mt-2 text-sm font-medium text-slate-900">
                {detail.identity?.name ??
                  detail.config.name ??
                  detail.agent.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Emoji / avatar
              </dt>
              <dd className="mt-2 text-sm font-medium text-slate-900">
                {detail.identity?.emoji ?? "Not configured"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Runtime summary
          </h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Model</dt>
              <dd className="mt-2 text-sm font-medium text-slate-900">
                {detail.config.model ?? "Not configured"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Workspace</dt>
              <dd className="mt-2 break-all text-sm font-medium text-slate-900">
                {detail.config.workspace ?? "Not configured"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Skill filter
              </dt>
              <dd className="mt-2 text-sm font-medium text-slate-900">
                {detail.config.skills?.length
                  ? `${detail.config.skills.length} selected`
                  : "All skills"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Default agent
              </dt>
              <dd className="mt-2 text-sm font-medium text-slate-900">
                {detail.agent.isDefault ? "Yes" : "No"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Agent health
        </h3>
        <p className="mt-2 text-sm text-slate-600">
          Read-only runtime context pulled from the OpenClaw gateway health
          snapshot.
        </p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-slate-500">Heartbeat</dt>
            <dd className="mt-2 text-sm font-medium text-slate-900">
              {detail.runtime.heartbeatEnabled
                ? (detail.runtime.heartbeatEvery ?? "Enabled")
                : "Disabled"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Sessions</dt>
            <dd className="mt-2 text-sm font-medium text-slate-900">
              {detail.runtime.sessionCount ?? 0}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Last activity
            </dt>
            <dd className="mt-2 text-sm font-medium text-slate-900">
              {formatLastActivity(detail.runtime.lastActivityAtMs)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Linked channels
            </dt>
            <dd className="mt-2 text-sm font-medium text-slate-900">
              {detail.runtime.linkedChannels.length}
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          {detail.runtime.linkedChannels.length ? (
            detail.runtime.linkedChannels.map((channel) => (
              <div
                key={`${channel.channel}:${channel.accountId}`}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              >
                {channel.channel}:{channel.accountId}
                {channel.botUsername ? ` (${channel.botUsername})` : ""}
              </div>
            ))
          ) : (
            <div className="text-sm text-slate-500">No linked channels.</div>
          )}
        </div>
      </div>

      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Core files
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              V1 only covers the core workspace files exposed by OpenClaw.
            </p>
          </div>
          <Link
            href={`/agents/${agentId}/files`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Manage files
          </Link>
        </div>
        <div className="mt-6 grid gap-3">
          {sortAndFilterAgentFiles(detail.files).map((file) => (
            <div
              key={file.name}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3"
            >
              <div>
                <div className="text-sm font-medium text-slate-900">
                  {file.name}
                </div>
                <div className="mt-1 text-xs text-slate-500">{file.path}</div>
              </div>
              <div className="text-xs font-medium text-slate-600">
                {file.missing ? "Missing" : `${file.size ?? 0} bytes`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
