import { describe, expect, it } from "vitest";

import { invoiceDisplayStatus, openDealsTotal, unpaidInvoiceTotal } from "@/lib/crm";

describe("invoice status", () => {
  const today = "2026-12-20";
  it("shows a sent invoice past its due date as overdue", () => {
    expect(invoiceDisplayStatus({ status: "sent", due_date: "2026-12-19" }, today)).toBe("overdue");
  });
  it("keeps a sent invoice due today or later as sent", () => {
    expect(invoiceDisplayStatus({ status: "sent", due_date: "2026-12-20" }, today)).toBe("sent");
  });
  it("never shows a paid invoice as overdue", () => {
    expect(invoiceDisplayStatus({ status: "paid", due_date: "2026-01-01" }, today)).toBe("paid");
  });
});

describe("totals", () => {
  it("adds up only deals that are not won or lost", () => {
    const deals = [
      { stage: "new", value: 1000 },
      { stage: "contacted", value: 2000 },
      { stage: "proposal", value: 3000 },
      { stage: "won", value: 5000 },
      { stage: "lost", value: 7000 },
    ];
    expect(openDealsTotal(deals)).toBe(6000);
  });
  it("adds up only invoices that were sent and are not paid", () => {
    const invoices = [
      { status: "draft", amount: 100 },
      { status: "sent", amount: 250 },
      { status: "sent", amount: 400 },
      { status: "paid", amount: 900 },
    ];
    expect(unpaidInvoiceTotal(invoices)).toBe(650);
  });
});
