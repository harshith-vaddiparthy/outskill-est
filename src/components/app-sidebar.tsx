import type { ComponentProps } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  FolderIcon,
  LayoutDashboardIcon,
  ReceiptTextIcon,
  SettingsIcon,
  TargetIcon,
  UsersIcon,
} from "lucide-react";

import { NavMain, type NavItem } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { profileQuery } from "@/lib/crm-queries";

const MAIN: NavItem[] = [
  { title: "Dashboard", to: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Clients", to: "/clients", icon: UsersIcon },
  { title: "Leads & Deals", to: "/deals", icon: TargetIcon },
  { title: "Projects", to: "/projects", icon: FolderIcon },
  { title: "Invoices", to: "/invoices", icon: ReceiptTextIcon },
];
const SECONDARY: NavItem[] = [{ title: "Settings", to: "/settings", icon: SettingsIcon }];

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  const { data: profile } = useSuspenseQuery(profileQuery);
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="p-1.5">
              <Link to="/dashboard">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
                  {profile.studioName.trim().charAt(0).toUpperCase() || "S"}
                </span>
                <span className="truncate text-base font-semibold">{profile.studioName}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={MAIN} />
        <NavMain items={SECONDARY} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser name={profile.studioName} email={profile.email} />
      </SidebarFooter>
    </Sidebar>
  );
}
