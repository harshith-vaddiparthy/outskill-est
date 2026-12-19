import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppSidebar } from "@/components/app-sidebar";
import { AssistantPanel, AssistantPanelProvider } from "@/components/assistant/assistant-panel";
import { RouteError } from "@/components/crm/bits";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/crm-queries";

// The session lives in the browser, so this whole section renders there and is gated here.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  errorComponent: RouteError,
  component: AppLayout,
});

function AppLayout() {
  return (
    <AssistantPanelProvider>
      <SidebarProvider>
        <AppSidebar variant="inset" />
        <SidebarInset className="min-w-0">
          <SiteHeader />
          <div className="@container/main flex min-w-0 flex-1 flex-col">
            <Outlet />
          </div>
        </SidebarInset>
        <AssistantPanel />
      </SidebarProvider>
    </AssistantPanelProvider>
  );
}
