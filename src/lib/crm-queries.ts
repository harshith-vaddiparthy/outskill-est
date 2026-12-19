import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { addDays, format, parseISO } from "date-fns";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("No data returned");
  return result.data;
}

async function fetchProfile() {
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, studio_name, currency")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return {
    userId: auth.user?.id ?? "",
    email: auth.user?.email ?? "",
    studioName: data?.studio_name ?? "My Studio",
    currency: data?.currency ?? "USD",
  };
}
export const profileQuery = queryOptions({ queryKey: ["profile"], queryFn: fetchProfile });

async function fetchClients(search: string | undefined) {
  let query = supabase.from("clients").select("*");
  if (search) query = query.ilike("name", `%${search}%`);
  return unwrap(await query.order("created_at", { ascending: false }).order("id"));
}
export type ClientRow = Awaited<ReturnType<typeof fetchClients>>[number];
export const clientsQuery = (search: string | undefined) =>
  queryOptions({
    queryKey: ["clients", "list", search ?? ""],
    queryFn: () => fetchClients(search),
  });

export const clientOptionsQuery = queryOptions({
  queryKey: ["clients", "options"],
  queryFn: async () => unwrap(await supabase.from("clients").select("id, name").order("name")),
});

export const clientQuery = (id: string) =>
  queryOptions({
    queryKey: ["clients", "detail", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });

async function fetchContacts(clientId: string) {
  return unwrap(
    await supabase.from("contacts").select("*").eq("client_id", clientId).order("created_at"),
  );
}
export type ContactRow = Awaited<ReturnType<typeof fetchContacts>>[number];
export const contactsQuery = (clientId: string) =>
  queryOptions({ queryKey: ["contacts", clientId], queryFn: () => fetchContacts(clientId) });

async function fetchDeals(clientId: string | undefined) {
  let query = supabase.from("deals").select("*, clients(name)");
  if (clientId) query = query.eq("client_id", clientId);
  return unwrap(await query.order("created_at", { ascending: false }).order("id"));
}
export type DealRow = Awaited<ReturnType<typeof fetchDeals>>[number];
export const dealsQuery = (clientId?: string) =>
  queryOptions({ queryKey: ["deals", clientId ?? "all"], queryFn: () => fetchDeals(clientId) });

type ProjectFilter = { status?: string | undefined; clientId?: string | undefined };
async function fetchProjects(filter: ProjectFilter) {
  let query = supabase.from("projects").select("*, clients(name)");
  if (filter.status) query = query.eq("status", filter.status);
  if (filter.clientId) query = query.eq("client_id", filter.clientId);
  return unwrap(await query.order("created_at", { ascending: false }).order("id"));
}
export type ProjectRow = Awaited<ReturnType<typeof fetchProjects>>[number];
export const projectsQuery = (filter: ProjectFilter = {}) =>
  queryOptions({
    queryKey: ["projects", filter.status ?? "all", filter.clientId ?? "all"],
    queryFn: () => fetchProjects(filter),
  });

async function fetchInvoices(clientId: string | undefined) {
  let query = supabase.from("invoices").select("*, clients(name), projects(name)");
  if (clientId) query = query.eq("client_id", clientId);
  return unwrap(await query.order("issue_date", { ascending: false }).order("id"));
}
export type InvoiceRow = Awaited<ReturnType<typeof fetchInvoices>>[number];
export const invoicesQuery = (clientId?: string) =>
  queryOptions({
    queryKey: ["invoices", clientId ?? "all"],
    queryFn: () => fetchInvoices(clientId),
  });

export const invoiceCountQuery = queryOptions({
  queryKey: ["invoices", "count"],
  queryFn: async () => {
    const { count, error } = await supabase
      .from("invoices")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return count ?? 0;
  },
});

const statsSchema = z.object({
  active_clients: z.number(),
  open_deals_count: z.number(),
  open_deals_value: z.number(),
  projects_in_progress: z.number(),
  unpaid_total: z.number(),
  overdue_count: z.number(),
  monthly: z.array(z.object({ month: z.string(), invoiced: z.number(), paid: z.number() })),
});
export type DashboardStats = z.infer<typeof statsSchema>;

export const dashboardStatsQuery = (today: string) =>
  queryOptions({
    queryKey: ["dashboard", "stats", today],
    queryFn: async () =>
      statsSchema.parse(unwrap(await supabase.rpc("dashboard_stats", { p_today: today }))),
  });

/** Projects due within two weeks (or already late) and invoices past their due date. */
export const attentionQuery = (today: string) =>
  queryOptions({
    queryKey: ["dashboard", "attention", today],
    queryFn: async () => {
      const soon = format(addDays(parseISO(today), 14), "yyyy-MM-dd");
      const [projects, invoices] = await Promise.all([
        supabase
          .from("projects")
          .select("id, name, deadline, status, client_id, clients(name)")
          .neq("status", "done")
          .lte("deadline", soon)
          .order("deadline")
          .order("id")
          .limit(10),
        supabase
          .from("invoices")
          .select("id, number, amount, due_date, client_id, clients(name)")
          .eq("status", "sent")
          .lt("due_date", today)
          .order("due_date")
          .order("id")
          .limit(10),
      ]);
      return { projects: unwrap(projects), invoices: unwrap(invoices) };
    },
  });

async function fetchAssistantMessages() {
  const latest = unwrap(
    await supabase
      .from("assistant_messages")
      .select("id, role, content")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(200),
  );
  return latest.toReversed();
}
export type AssistantMessageRow = Awaited<ReturnType<typeof fetchAssistantMessages>>[number];
/** The saved chat with the assistant, oldest first. Refreshed by the chat itself after each reply. */
export const assistantMessagesQuery = queryOptions({
  queryKey: ["assistant", "messages"],
  queryFn: fetchAssistantMessages,
  staleTime: Infinity,
  refetchOnWindowFocus: false,
});
