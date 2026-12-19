import { supabase } from "@/integrations/supabase/client";

import { ok } from "./crm-mutations";
import { buildExampleRows } from "./example-rows";

function need(map: Map<string, string>, name: string): string {
  const id = map.get(name);
  if (!id) throw new Error(`Example data is missing "${name}"`);
  return id;
}

/** Adds a set of made-up clients, deals, projects and invoices, each marked as example data. */
export async function addExampleData(today: string) {
  const existing = await supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .eq("is_example", true);
  if (existing.error) throw new Error(existing.error.message);
  if ((existing.count ?? 0) > 0) throw new Error("Example data is already in your workspace.");

  const rows = buildExampleRows(today);

  const clients = await supabase
    .from("clients")
    .insert(rows.clients.map((client) => ({ ...client, is_example: true })))
    .select("id, name");
  if (clients.error) throw new Error(clients.error.message);
  const clientId = new Map(clients.data.map((client) => [client.name, client.id]));

  await ok(
    supabase.from("contacts").insert(
      rows.contacts.map(({ client, ...contact }) => ({
        ...contact,
        client_id: need(clientId, client),
        is_example: true,
      })),
    ),
  );

  await ok(
    supabase.from("deals").insert(
      rows.deals.map(({ client, ...deal }) => ({
        ...deal,
        client_id: need(clientId, client),
        is_example: true,
      })),
    ),
  );

  const projects = await supabase
    .from("projects")
    .insert(
      rows.projects.map(({ client, ...project }) => ({
        ...project,
        client_id: need(clientId, client),
        is_example: true,
      })),
    )
    .select("id, name");
  if (projects.error) throw new Error(projects.error.message);
  const projectId = new Map(projects.data.map((project) => [project.name, project.id]));

  await ok(
    supabase.from("invoices").insert(
      rows.invoices.map(({ client, project, ...invoice }) => ({
        ...invoice,
        client_id: need(clientId, client),
        project_id: project === null ? null : need(projectId, project),
        is_example: true,
      })),
    ),
  );
}

/** Removes every example client along with its contacts, deals, projects and invoices. */
export async function clearExampleData() {
  await ok(supabase.from("clients").delete().eq("is_example", true));
}
