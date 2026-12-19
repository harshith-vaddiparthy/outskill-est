import { format, parseISO } from "date-fns";

export type Option = { value: string; label: string };

export const DEAL_STAGES: Option[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "proposal", label: "Proposal sent" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];
export const OPEN_DEAL_STAGES = ["new", "contacted", "proposal"];

export const PROJECT_STATUSES: Option[] = [
  { value: "planned", label: "Planned" },
  { value: "in_progress", label: "In progress" },
  { value: "in_review", label: "In review" },
  { value: "done", label: "Done" },
];

export const INVOICE_STATUSES: Option[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
];

export const CLIENT_STATUSES: Option[] = [
  { value: "active", label: "Active" },
  { value: "past", label: "Past" },
];

export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AUD", "CAD", "SGD", "AED", "JPY"];

export function labelFor(options: Option[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

/** Today's date in the visitor's own time zone, as YYYY-MM-DD. */
export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

/** A sent invoice that is past its due date and not paid shows as overdue. */
export function invoiceDisplayStatus(
  invoice: { status: string; due_date: string },
  today: string,
): string {
  if (invoice.status === "sent" && invoice.due_date < today) return "overdue";
  return invoice.status;
}

/** Total value of deals that are neither won nor lost. */
export function openDealsTotal(deals: { stage: string; value: number }[]): number {
  return deals
    .filter((deal) => OPEN_DEAL_STAGES.includes(deal.stage))
    .reduce((sum, deal) => sum + deal.value, 0);
}

/** Total of invoices that were sent and are not paid yet (overdue ones included). */
export function unpaidInvoiceTotal(invoices: { status: string; amount: number }[]): number {
  return invoices
    .filter((invoice) => invoice.status === "sent")
    .reduce((sum, invoice) => sum + invoice.amount, 0);
}

export function formatMoney(amount: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return format(parseISO(iso), "d MMM yyyy");
}
