import { useRouterState } from "@tanstack/react-router";

import { AssistantTrigger } from "@/components/assistant/assistant-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

const TITLES: [string, string][] = [
  ["/dashboard", "Dashboard"],
  ["/clients", "Clients"],
  ["/deals", "Leads & Deals"],
  ["/projects", "Projects"],
  ["/invoices", "Invoices"],
  ["/settings", "Settings"],
];

export function SiteHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const title = TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "Studiodesk";
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
        <h1 className="text-base font-medium">{title}</h1>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <AssistantTrigger />
        </div>
      </div>
    </header>
  );
}
