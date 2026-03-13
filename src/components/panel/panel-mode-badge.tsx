"use client";

import { useEffect, useState } from "react";

import { formatOpenClawModeLabel } from "@/lib/openclaw/presentation";

type HealthResponse = {
  mode?: "mock" | "gateway";
  error?: string;
};

export function PanelModeBadge() {
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"mock" | "gateway" | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/openclaw/health", {
          cache: "no-store",
        });
        const payload = (await response.json()) as HealthResponse;
        if (!response.ok || !payload.mode) {
          throw new Error(payload.error ?? "Failed to load mode.");
        }
        if (!cancelled) {
          setMode(payload.mode);
        }
      } catch (_error) {
        if (!cancelled) {
          setMode(null);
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
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
      {formatOpenClawModeLabel(mode, loading)}
    </span>
  );
}
