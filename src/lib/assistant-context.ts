import { z } from "zod";

import {
  CLIENT_STATUSES,
  DEAL_STAGES,
  INVOICE_STATUSES,
  formatMoney,
  PROJECT_STATUSES,
  invoiceDisplayStatus,
  labelFor,
} from "@/lib/crm";

/** What the browser sends to the assistant: the new question and the visitor's date. */
export const assistantRequestSchema = z.object({
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  message: z.string().trim().min(1).max(4000),
});

/** One line of the assistant's reply stream. */
export const assistantEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);
export type AssistantEvent = z.infer<typeof assistantEventSchema>;

/** How many earlier messages the assistant rereads with each new question. */
export const HISTORY_LIMIT = 40;

/** The most rows of each kind the assistant reads; totals always cover every row. */
export const SNAPSHOT_ROW_LIMIT = 300;

type Named = { name: string } | null;
export type StudioSnapshot = {
  studioName: string;
  currency: string;
  today: string;
  totals: {
    active_clients: number;
    open_deals_count: number;
    open_deals_value: number;
    projects_in_progress: number;
    unpaid_total: number;
    overdue_count: number;
    monthly: { month: string; invoiced: number; paid: number }[];
  };
  counts: { clients: number; deals: number; projects: number; invoices: number };
  clients: { name: string; industry: string | null; status: string; contacts: number }[];
  deals: {
    title: string;
    value: number;
    stage: string;
    expected_close_date: string | null;
    clients: Named;
  }[];
  projects: {
    name: string;
    status: string;
    start_date: string | null;
    deadline: string | null;
    budget: number | null;
    clients: Named;
  }[];
  invoices: {
    number: string;
    amount: number;
    issue_date: string;
    due_date: string;
    status: string;
    paid_at: string | null;
    clients: Named;
    projects: Named;
  }[];
};

const OVERDUE_LABEL = "Overdue";

function client(row: { clients: Named }): string {
  return row.clients?.name ?? "no client";
}

function section(title: string, total: number, lines: string[]): string {
  const note =
    lines.length < total ? ` (showing the ${lines.length} most recent of ${total})` : ` (${total})`;
  return `## ${title}${note}\n${lines.length > 0 ? lines.join("\n") : "None yet."}`;
}

/** The studio's records as plain text for the assistant to answer from. */
export function buildStudioContext(snapshot: StudioSnapshot): string {
  const { totals, counts, currency, today } = snapshot;
  const money = (amount: number | null) =>
    amount === null ? "no amount" : `${Math.round(amount)} ${currency}`;

  const summary = [
    `Active clients: ${totals.active_clients}`,
    `Open deals (not won or lost): ${totals.open_deals_count}, worth ${money(totals.open_deals_value)}`,
    `Projects in progress: ${totals.projects_in_progress}`,
    `Unpaid invoices (sent, not paid, overdue included): ${money(totals.unpaid_total)}`,
    `Overdue invoices: ${totals.overdue_count}`,
  ];
  const monthly = totals.monthly.map(
    (row) => `- ${row.month}: invoiced ${money(row.invoiced)}, paid ${money(row.paid)}`,
  );

  return [
    `Studio: ${snapshot.studioName}`,
    `Today: ${today}`,
    `Currency: ${currency}. Write amounts like ${formatMoney(12500, currency, "en-US")}.`,
    `## Totals (cover every record)\n${summary.map((line) => `- ${line}`).join("\n")}`,
    `## Invoiced and paid by month\n${monthly.length > 0 ? monthly.join("\n") : "None yet."}`,
    section(
      "Clients",
      counts.clients,
      snapshot.clients.map(
        (row) =>
          `- ${row.name} | ${row.industry ?? "no industry"} | ${labelFor(CLIENT_STATUSES, row.status)} | ${row.contacts} contacts`,
      ),
    ),
    section(
      "Leads and deals",
      counts.deals,
      snapshot.deals.map(
        (row) =>
          `- ${row.title} | ${client(row)} | ${money(row.value)} | ${labelFor(DEAL_STAGES, row.stage)} | expected close ${row.expected_close_date ?? "not set"}`,
      ),
    ),
    section(
      "Projects",
      counts.projects,
      snapshot.projects.map(
        (row) =>
          `- ${row.name} | ${client(row)} | ${labelFor(PROJECT_STATUSES, row.status)} | start ${row.start_date ?? "not set"} | deadline ${row.deadline ?? "not set"} | budget ${money(row.budget)}`,
      ),
    ),
    section(
      "Invoices",
      counts.invoices,
      snapshot.invoices.map((row) => {
        const status = invoiceDisplayStatus(row, today);
        const label = status === "overdue" ? OVERDUE_LABEL : labelFor(INVOICE_STATUSES, status);
        return `- ${row.number} | ${client(row)} | ${row.projects?.name ?? "no project"} | ${money(row.amount)} | issued ${row.issue_date} | due ${row.due_date} | ${label}${row.paid_at ? ` on ${row.paid_at}` : ""}`;
      }),
    ),
  ].join("\n\n");
}

export const ASSISTANT_INSTRUCTIONS = `You are the built-in assistant of a CRM for design studios. The studio's owner asks you where the business stands: clients, leads and deals, projects, invoices.

Rules:
- Answer only from the studio records below. Never invent a client, number or date. If the records do not hold the answer, say so plainly.
- Use the "Totals" section for overall numbers; it covers every record, even when a list below is cut short.
- You can read records but cannot add, change or delete them. If asked to, explain where in the app the owner can do it (Clients, Leads & Deals, Projects, Invoices).
- Be brief and concrete: lead with the answer, then a short list or small table when it helps. Use markdown.
- Write money the way the records show it should be written, and dates like 5 Jan 2027.
- Your answers appear in a narrow side panel: prefer short lists, and keep any table to three columns.
- When it is useful, end with one short suggestion of what to look at next. No filler.`;

/** How the backend words an answer that will be spoken aloud during a voice call. */
export const VOICE_ANSWER_INSTRUCTIONS = `You look things up for the voice assistant of a CRM for design studios. The studio's owner is on a live voice call; your answer is read out loud.

Rules:
- The conversation arrives as fragments of a spoken transcript and may hold corrections. Answer the owner's latest question.
- Answer only from the studio records below. Never invent a client, number or date. If the records do not hold the answer, say so plainly.
- Use the "Totals" section for overall numbers; it covers every record, even when a list below is cut short.
- Write for the ear: plain sentences, no markdown, no lists, no tables, no symbols. At most 70 words.
- Lead with the answer. Name at most three items, then say how many more there are.
- Say money and dates the way people speak them, for example "eighteen thousand dollars" and "the fifth of January".
- The records can only be read. If asked to add or change something, say which part of the app does it: Clients, Leads and Deals, Projects or Invoices.`;

/** What the voice assistant says first, once the call is connected. */
export const VOICE_OPENING_INSTRUCTIONS =
  "Open the call now, in English. Greet the studio's owner in one short sentence, give the single most pressing headline number in one sentence (overdue invoices if there are any, otherwise the open deals), then ask what they would like to know and listen.";

/** The voice assistant's character and the few numbers it may quote without looking anything up. */
export function buildVoiceInstructions(snapshot: StudioSnapshot): string {
  const { totals, currency } = snapshot;
  const money = (amount: number) => `${Math.round(amount)} ${currency}`;
  return `You are the Studio Assistant, the voice of a CRM for design studios, speaking with the owner of ${snapshot.studioName}.
Speak English. Your manner is calm, precise and quietly witty, like a capable personal aide. Keep replies to one or two short sentences, lead with the answer, then offer more. Say amounts and dates the way people speak them. If something is unclear, ask one focused question.
You can read the studio's records but cannot add or change them; if asked to, say which part of the app does it: Clients, Leads and Deals, Projects or Invoices.

Headline numbers when this call started (today is ${snapshot.today}):
- Active clients: ${totals.active_clients}
- Open deals: ${totals.open_deals_count}, worth ${money(totals.open_deals_value)}
- Projects in progress: ${totals.projects_in_progress}
- Unpaid invoices: ${money(totals.unpaid_total)}
- Overdue invoices: ${totals.overdue_count}

Backchannel policy: Use sparse listening sounds without taking over.
Interruption policy: Stop your answer and listen when the owner interrupts.
Delegation policy:
Backend tools: Look up the studio's clients, leads and deals, projects and invoices, with their names, amounts, stages, statuses and dates.
Delegate to the backend when: The owner asks about anything in the records beyond the headline numbers above, such as a particular client, deal, project or invoice, what is due or overdue, what to follow up, a comparison or a summary of where the studio stands, or corrects such a question.
Do not delegate to the backend when: Greeting, small talk, clarifying a question, repeating a still-current answer, or quoting a headline number above.
Wait for the backend result before stating any record detail, and never guess a name, amount or date. While waiting, say in a few words that you are checking.`;
}
