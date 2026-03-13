"use client";

import {
  BookOpen02Icon,
  BotIcon,
  ChartRingIcon,
  CommandIcon,
  Key02Icon,
  MessageMultiple02Icon,
  Settings02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { NavMain } from "@/components/nav-main";
import { PanelModeBadge } from "@/components/panel/panel-mode-badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { getPrimaryNavSections } from "@/lib/panel/navigation";
import { cn } from "@/lib/utils";

const PRIMARY_NAV_ICONS: Record<string, typeof BotIcon> = {
  "/agents": BotIcon,
  "/models": Key02Icon,
  "/skills": BookOpen02Icon,
  "/channels": MessageMultiple02Icon,
  "/automation": ChartRingIcon,
  "/settings": Settings02Icon,
};

export function AppSidebar({
  className,
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const mainItems = getPrimaryNavSections().map((item) => ({
    ...item,
    icon: (
      <HugeiconsIcon
        icon={PRIMARY_NAV_ICONS[item.href] ?? Settings02Icon}
        strokeWidth={2}
      />
    ),
  }));

  return (
    <Sidebar
      variant="inset"
      collapsible="icon"
      className={cn(className)}
      {...props}
    >
      <SidebarHeader className="group-data-[collapsible=icon]:px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="group-data-[collapsible=icon]:size-12! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
              tooltip="OpenClaw Panel"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <HugeiconsIcon
                  icon={CommandIcon}
                  strokeWidth={2}
                  className="size-4"
                />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-medium">OpenClaw Panel</span>
                <span className="truncate text-xs">Sidebar 08 shell</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={mainItems} />
      </SidebarContent>
      <SidebarFooter className="group-data-[collapsible=icon]:px-2">
        <div className="rounded-xl border border-sidebar-border/70 bg-sidebar-accent/40 px-2 py-2 group-data-[collapsible=icon]:hidden">
          <PanelModeBadge />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
