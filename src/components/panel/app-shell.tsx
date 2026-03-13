"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { getPrimaryNavLabel, getShellBreadcrumb } from "@/lib/panel/navigation";

import { HoverHint } from "./hover-hint";

export function AppShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const breadcrumb = getShellBreadcrumb(pathname);
  const primaryLabel =
    breadcrumb.primary?.label ?? getPrimaryNavLabel(pathname);
  const secondaryLabel = breadcrumb.secondary?.label ?? title;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="h-svh overflow-hidden bg-[radial-gradient(circle_at_top_left,#e0e7ff_0%,#f8fafc_24%,#f8fafc_100%)]">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-14">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-1 data-vertical:h-4 data-vertical:self-auto"
          />
          <div className="flex min-w-0 items-center gap-2">
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap gap-1.5 text-sm sm:gap-2.5">
                <BreadcrumbItem className="shrink-0">
                  {breadcrumb.primary ? (
                    <BreadcrumbLink
                      asChild
                      className="font-medium text-slate-500"
                    >
                      <Link href={breadcrumb.primary.href}>{primaryLabel}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <span className="font-medium text-slate-500">
                      {primaryLabel}
                    </span>
                  )}
                </BreadcrumbItem>
                {secondaryLabel && secondaryLabel !== primaryLabel ? (
                  <>
                    <BreadcrumbSeparator className="text-slate-400" />
                    <BreadcrumbItem className="min-w-0">
                      <BreadcrumbPage className="truncate text-sm font-semibold text-slate-950">
                        {secondaryLabel}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                ) : null}
              </BreadcrumbList>
            </Breadcrumb>
            <div className="shrink-0">
              <HoverHint>{description}</HoverHint>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
