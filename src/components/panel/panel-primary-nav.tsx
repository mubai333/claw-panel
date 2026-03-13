"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { PRIMARY_NAV_ITEMS } from "@/lib/panel/navigation";

export function PanelPrimaryNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-2">
      {PRIMARY_NAV_ITEMS.map((item) => {
        const active =
          item.status === "active" &&
          (pathname === item.href || pathname.startsWith(`${item.href}/`));

        if (item.status === "planned") {
          return (
            <div
              key={item.href}
              className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm"
            >
              <div className="font-medium text-slate-700">{item.label}</div>
              <div className="mt-1 text-xs text-slate-500">
                {item.description}
              </div>
            </div>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-2xl border px-4 py-3 text-sm transition ${
              active
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <div className="font-medium">{item.label}</div>
            <div
              className={`mt-1 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}
            >
              {item.description}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
