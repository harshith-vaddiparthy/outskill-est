import { describe, expect, it } from "vitest";

import { buildStudioContext, type StudioSnapshot } from "@/lib/assistant-context";

const snapshot: StudioSnapshot = {
  studioName: "North Studio",
  currency: "USD",
  today: "2026-12-20",
  totals: {
    active_clients: 1,
    open_deals_count: 1,
    open_deals_value: 12000,
    projects_in_progress: 0,
    unpaid_total: 4000,
    overdue_count: 1,
    monthly: [],
  },
  counts: { clients: 1, deals: 5, projects: 0, invoices: 2 },
  clients: [{ name: "Verde Market", industry: "Grocery", status: "active", contacts: 2 }],
  deals: [
    {
      title: "Rebrand",
      value: 12000,
      stage: "proposal",
      expected_close_date: null,
      clients: { name: "Verde Market" },
    },
  ],
  projects: [],
  invoices: [
    {
      number: "INV-1",
      amount: 4000,
      issue_date: "2026-11-01",
      due_date: "2026-12-01",
      status: "sent",
      paid_at: null,
      clients: { name: "Verde Market" },
      projects: null,
    },
    {
      number: "INV-2",
      amount: 900,
      issue_date: "2026-12-10",
      due_date: "2027-01-10",
      status: "sent",
      paid_at: null,
      clients: { name: "Verde Market" },
      projects: null,
    },
  ],
};

describe("what the assistant is told about the studio", () => {
  const context = buildStudioContext(snapshot);

  it("calls a sent invoice past its due date overdue, and a later one sent", () => {
    expect(context).toMatch(/INV-1 .* \| Overdue$/m);
    expect(context).toMatch(/INV-2 .* \| Sent$/m);
  });
  it("says when a list is cut short so totals are not taken from it", () => {
    expect(context).toContain("## Leads and deals (showing the 1 most recent of 5)");
    expect(context).toContain("Open deals (not won or lost): 1, worth 12000 USD");
  });
});
