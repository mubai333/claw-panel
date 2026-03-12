"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  canSwitchAgentFile,
  getAgentFileDescription,
  getAgentFileEditorHint,
  getAgentFileSidebarMeta,
  sortAndFilterAgentFiles,
} from "@/lib/openclaw/files";
import type { AgentFileDetail, AgentFileSummary } from "@/lib/openclaw/types";

type FilesResponse = {
  files?: AgentFileSummary[];
  error?: string;
};

type FileResponse = {
  file?: AgentFileDetail;
  error?: string;
};

export function AgentFilesView({ agentId }: { agentId: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [files, setFiles] = useState<AgentFileSummary[]>([]);
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [fileDetail, setFileDetail] = useState<AgentFileDetail | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadFiles() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/openclaw/agents/${agentId}/files`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as FilesResponse;
        if (!response.ok || !payload.files) {
          throw new Error(payload.error ?? "Failed to load files.");
        }
        const nextFiles = sortAndFilterAgentFiles(payload.files);
        if (!cancelled) {
          setFiles(nextFiles);
          setActiveFileName((current) => current ?? nextFiles[0]?.name ?? null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load files.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadFiles();

    return () => {
      cancelled = true;
    };
  }, [agentId]);

  useEffect(() => {
    if (!activeFileName) {
      return;
    }
    const fileName = activeFileName;

    let cancelled = false;

    async function loadFile() {
      setError(null);
      setNotice(null);
      try {
        const response = await fetch(
          `/api/openclaw/agents/${agentId}/files/${encodeURIComponent(fileName)}`,
          {
            cache: "no-store",
          },
        );
        const payload = (await response.json()) as FileResponse;
        if (!response.ok || !payload.file) {
          throw new Error(payload.error ?? "Failed to load file.");
        }
        if (!cancelled) {
          setFileDetail(payload.file);
          setDraft(payload.file.content);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load file.",
          );
        }
      }
    }

    void loadFile();

    return () => {
      cancelled = true;
    };
  }, [agentId, activeFileName]);

  useEffect(() => {
    if (!fileDetail) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (draft === fileDetail.content) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [draft, fileDetail]);

  async function handleSave() {
    if (!activeFileName) {
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/openclaw/agents/${agentId}/files/${encodeURIComponent(activeFileName)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: draft }),
        },
      );
      const payload = (await response.json()) as FileResponse;
      if (!response.ok || !payload.file) {
        throw new Error(payload.error ?? "Failed to save file.");
      }

      setFileDetail(payload.file);
      setDraft(payload.file.content);
      setFiles((current) =>
        current.map((file) =>
          file.name === payload.file?.name
            ? {
                ...file,
                missing: payload.file.missing,
                size: payload.file.size,
                updatedAtMs: payload.file.updatedAtMs,
              }
            : file,
        ),
      );
      setNotice("File saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Failed to save file.",
      );
    } finally {
      setSaving(false);
    }
  }

  const dirty = fileDetail ? draft !== fileDetail.content : false;

  function handleSelectFile(fileName: string) {
    if (fileName === activeFileName) {
      return;
    }
    if (!canSwitchAgentFile({ dirty, nextFileName: fileName })) {
      const confirmed = window.confirm(
        "You have unsaved changes. Discard them and open another file?",
      );
      if (!confirmed) {
        return;
      }
    }
    setNotice(null);
    setError(null);
    setActiveFileName(fileName);
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
              Files
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Core workspace files
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-slate-600">
              V1 only covers the core files exposed by OpenClaw. No file tree,
              no upload, no rename, no delete.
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

      {error ? (
        <div className="rounded-[28px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-[28px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-sm">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <div className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="px-2 pb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Available files
          </h3>
          <div className="space-y-2">
            {loading ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-500">
                Loading files...
              </div>
            ) : null}
            {files.map((file) => {
              const active = file.name === activeFileName;
              return (
                <button
                  key={file.name}
                  type="button"
                  onClick={() => handleSelectFile(file.name)}
                  className={`block w-full rounded-2xl border px-4 py-3 text-left transition ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <div className="text-sm font-medium">{file.name}</div>
                  <div
                    className={`mt-1 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                  >
                    {getAgentFileDescription(file.name)}
                  </div>
                  <div
                    className={`mt-2 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
                  >
                    {getAgentFileSidebarMeta(file)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          {!fileDetail ? (
            <div className="rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-500">
              Select a file to start editing.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-950">
                    {fileDetail.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {fileDetail.path}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {getAgentFileDescription(fileDetail.name)}
                  </p>
                </div>
                <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {fileDetail.missing ? "Not created yet" : "Existing file"}
                </div>
              </div>

              <div
                className={`mt-4 rounded-2xl px-4 py-3 text-sm ${
                  fileDetail.missing
                    ? "border border-amber-200 bg-amber-50 text-amber-800"
                    : "border border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {getAgentFileEditorHint(fileDetail)}
              </div>

              <div className="mt-5">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className="min-h-[420px] w-full rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-4 font-mono text-sm leading-6 text-slate-900 outline-none transition focus:border-slate-300 focus:bg-white"
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-slate-500">
                  {dirty
                    ? "Unsaved changes"
                    : fileDetail.missing
                      ? "This file will be created on first save"
                      : "No unsaved changes"}
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setDraft(fileDetail.content)}
                    disabled={!dirty}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saving || !dirty}
                    className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save file"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
