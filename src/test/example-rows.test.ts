import { describe, expect, it } from "vitest";

import { buildExampleRows } from "@/lib/example-rows";

describe("example data", () => {
  const rows = buildExampleRows("2026-12-20");
  const clients = new Set(rows.clients.map((client) => client.name));
  const projects = new Map(rows.projects.map((project) => [project.name, project.client]));

  it("links every record to a client that exists", () => {
    const linked = [...rows.contacts, ...rows.deals, ...rows.projects, ...rows.invoices];
    expect(linked.filter((row) => !clients.has(row.client))).toEqual([]);
    expect(clients.size).toBe(rows.clients.length);
  });

  it("links each invoice to a project of the same client", () => {
    expect(projects.size).toBe(rows.projects.length);
    const wrong = rows.invoices.filter(
      (invoice) => invoice.project !== null && projects.get(invoice.project) !== invoice.client,
    );
    expect(wrong).toEqual([]);
  });

  it("numbers invoices once each, in date order, and never due before issue", () => {
    expect(new Set(rows.invoices.map((invoice) => invoice.number)).size).toBe(rows.invoices.length);
    const issued = rows.invoices.map((invoice) => invoice.issue_date);
    expect(issued).toEqual(issued.toSorted());
    expect(rows.invoices.filter((invoice) => invoice.due_date < invoice.issue_date)).toEqual([]);
  });
});
