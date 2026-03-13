"use client";

import type { ReactNode } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function HoverHint({ children }: { children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-[10px] font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-800"
          aria-label="Show details"
        >
          i
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-sm leading-5">
        {children}
      </TooltipContent>
    </Tooltip>
  );
}
