import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { SNAPSHOT_ROW_LIMIT, type StudioSnapshot } from "@/lib/assistant-context";

type Client = SupabaseClient<Database>;
export type StudioClient = Client;

const totalsSchema = z.object({
  active_clients: z.number(),
  open_deals_count: z.number(),
  open_deals_value: z.number(),
  projects_in_progress: z.number(),
  unpaid_total: z.number(),
  overdue_count: z.number(),
  monthly: z.array(z.object({ month: z.string(), invoiced: z.number(), paid: z.number() })),
});

/** A database client that acts as the signed-in studio, or null when the request is not signed in. */
export async function studioClientFromRequest(request: Request): Promise<Client | null> {
  const header = request.headers.get("authorization") ?? "";
  return studioClientFromToken(header.startsWith("Bearer ") ? header.slice(7) : "");
}

/** A database client that acts as the studio holding this sign-in token, or null when it is not valid. */
export async function studioClientFromToken(token: string): Promise<Client | null> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The backend connection is not configured.");
  if (token.split(".").length !== 3) return null;

  const client = createClient<Database>(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getClaims(token);
  if (error || !data?.claims.sub) return null;
  return client;
}

function rows<T>(result: { data: T[] | null; error: { message: string } | null }): T[] {
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

function total(result: { count: number | null; error: { message: string } | null }): number {
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

/** Reads the studio's records under row-level security, so only the caller's own rows come back. */
export async function loadStudioSnapshot(client: Client, today: string): Promise<StudioSnapshot> {
  const exact = { count: "exact" } as const;
  const [profile, stats, clients, deals, projects, invoices] = await Promise.all([
    client.from("profiles").select("studio_name, currency").maybeSingle(),
    client.rpc("dashboard_stats", { p_today: today }),
    client
      .from("clients")
      .select("name, industry, status, contacts(count)", exact)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(SNAPSHOT_ROW_LIMIT),
    client
      .from("deals")
      .select("title, value, stage, expected_close_date, clients(name)", exact)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(SNAPSHOT_ROW_LIMIT),
    client
      .from("projects")
      .select("name, status, start_date, deadline, budget, clients(name)", exact)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(SNAPSHOT_ROW_LIMIT),
    client
      .from("invoices")
      .select(
        "number, amount, issue_date, due_date, status, paid_at, clients(name), projects(name)",
        exact,
      )
      .order("issue_date", { ascending: false })
      .order("id")
      .limit(SNAPSHOT_ROW_LIMIT),
  ]);
  if (profile.error) throw new Error(profile.error.message);
  if (stats.error) throw new Error(stats.error.message);

  return {
    studioName: profile.data?.studio_name ?? "My Studio",
    currency: profile.data?.currency ?? "USD",
    today,
    totals: totalsSchema.parse(stats.data),
    counts: {
      clients: total(clients),
      deals: total(deals),
      projects: total(projects),
      invoices: total(invoices),
    },
    clients: rows(clients).map((row) => ({
      name: row.name,
      industry: row.industry,
      status: row.status,
      contacts: row.contacts[0]?.count ?? 0,
    })),
    deals: rows(deals),
    projects: rows(projects),
    invoices: rows(invoices),
  };
}

/** Saves one chat message for the signed-in studio. */
export async function saveAssistantMessage(
  client: Client,
  role: "user" | "assistant",
  content: string,
): Promise<void> {
  const { error } = await client.from("assistant_messages").insert({ role, content });
  if (error) throw new Error(error.message);
}

/** The latest messages of the studio's chat, oldest first. */
export async function loadAssistantHistory(client: Client, limit: number) {
  const latest = rows(
    await client
      .from("assistant_messages")
      .select("role, content")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(limit),
  );
  return latest.toReversed().map((row) => ({
    role: row.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: row.content,
  }));
}
