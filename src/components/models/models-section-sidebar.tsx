"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { MODELS_SECTION_ITEMS } from "@/lib/panel/navigation";

export function ModelsSectionSidebar() {
  const pathname = usePathname();

  return (
    <div className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Models
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            This column is the `Models` section layer only. It should host model
            work areas, not agent-scoped detail tabs.
          </p>
        </div>

        <div className="space-y-2">
          {MODELS_SECTION_ITEMS.map((item) => {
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
                className={`block rounded-2xl border px-4 py-3 text-sm transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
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
        </div>
      </section>
    </div>
  );
}
