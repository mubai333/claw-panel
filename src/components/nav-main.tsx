"use client";

import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import {
  getInitialNavSectionOpenState,
  getNextNavSectionOpenState,
  getPersistedNavSectionOpenState,
  matchesNavPath,
  type NavSection,
  syncNavSectionOpenState,
} from "@/lib/panel/navigation";
import { cn } from "@/lib/utils";

const NAV_SECTIONS_STORAGE_KEY = "openclaw:sidebar-open-sections";

export function NavMain({
  items,
}: {
  items: Array<NavSection & { icon: React.ReactNode }>;
}) {
  const pathname = usePathname();
  const [hasHydratedOpenSections, setHasHydratedOpenSections] = useState(false);
  const [openSections, setOpenSections] = useState(() =>
    getInitialNavSectionOpenState(items, pathname),
  );

  useEffect(() => {
    try {
      const storedState = window.sessionStorage.getItem(
        NAV_SECTIONS_STORAGE_KEY,
      );

      setOpenSections(
        getPersistedNavSectionOpenState(
          items,
          pathname,
          storedState ? JSON.parse(storedState) : null,
        ),
      );
    } catch {
      setOpenSections(getInitialNavSectionOpenState(items, pathname));
    } finally {
      setHasHydratedOpenSections(true);
    }
  }, [items, pathname]);

  useEffect(() => {
    setOpenSections((currentState) =>
      syncNavSectionOpenState(currentState, items, pathname),
    );
  }, [items, pathname]);

  useEffect(() => {
    if (!hasHydratedOpenSections) {
      return;
    }

    window.sessionStorage.setItem(
      NAV_SECTIONS_STORAGE_KEY,
      JSON.stringify(openSections),
    );
  }, [hasHydratedOpenSections, openSections]);

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Navigation</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const active =
            item.status === "active" && matchesNavPath(pathname, item.href);
          const hasChildren = Boolean(item.items?.length);

          if (!hasChildren) {
            if (item.status === "planned") {
              return (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    disabled
                    tooltip={item.description}
                    className="cursor-default opacity-60"
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            }

            return (
              <SidebarMenuItem key={item.label}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  tooltip={item.description}
                >
                  <Link href={item.href}>
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          }

          return (
            <Collapsible
              key={item.label}
              asChild
              open={openSections[item.href] ?? false}
              onOpenChange={() => {
                setOpenSections((currentState) =>
                  getNextNavSectionOpenState(currentState, item.href),
                );
              }}
            >
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={active}
                  tooltip={item.description}
                  onClick={() => {
                    setOpenSections((currentState) =>
                      getNextNavSectionOpenState(currentState, item.href),
                    );
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </SidebarMenuButton>
                <CollapsibleTrigger asChild>
                  <SidebarMenuAction className="data-[state=open]:rotate-90">
                    <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
                    <span className="sr-only">Toggle {item.label}</span>
                  </SidebarMenuAction>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => {
                      const childActive =
                        subItem.status === "active" &&
                        matchesNavPath(pathname, subItem.href);

                      return (
                        <SidebarMenuSubItem key={subItem.href}>
                          {subItem.status === "active" ? (
                            <SidebarMenuSubButton
                              asChild
                              isActive={childActive}
                            >
                              <Link
                                href={subItem.href}
                                title={subItem.description}
                              >
                                <span>{subItem.label}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          ) : (
                            <SidebarMenuSubButton
                              className={cn("cursor-default opacity-60")}
                            >
                              <span title={subItem.description}>
                                {subItem.label}
                              </span>
                            </SidebarMenuSubButton>
                          )}
                        </SidebarMenuSubItem>
                      );
                    })}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
