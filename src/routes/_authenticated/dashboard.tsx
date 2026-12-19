import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { EmptyState, Page, RouteError, RouteNotFound, StatusBadge } from "@/components/crm/bits";
import { SectionCards } from "@/components/section-cards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatMoney, todayISO } from "@/lib/crm";
import { attentionQuery, dashboardStatsQuery, profileQuery } from "@/lib/crm-queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () =>
    pageHead("Dashboard", "Your studio at a glance: clients, deals, projects and invoices."),
  loader: async ({ context }) => {
    const today = todayISO();
    await Promise.all([
      context.queryClient.ensureQueryData(dashboardStatsQuery(today)),
      context.queryClient.ensureQueryData(attentionQuery(today)),
    ]);
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: DashboardPage,
});

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function DashboardPage() {
  const [today] = useState(todayISO);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: stats } = useSuspenseQuery(dashboardStatsQuery(today));
  const { data: attention } = useSuspenseQuery(attentionQuery(today));
  const money = (amount: number) => formatMoney(amount, profile.currency);
  const isEmpty =
    stats.active_clients === 0 &&
    stats.open_deals_count === 0 &&
    stats.projects_in_progress === 0 &&
    stats.monthly.every((row) => row.invoiced === 0);
  const rows = [
    ...attention.invoices.map((invoice) => ({
      key: `invoice-${invoice.id}`,
      kind: "Overdue invoice",
      tone: "overdue",
      name: invoice.number,
      clientId: invoice.client_id,
      client: invoice.clients.name,
      date: invoice.due_date,
      detail: money(invoice.amount),
    })),
    ...attention.projects.map((project) => ({
      key: `project-${project.id}`,
      kind:
        project.deadline !== null && project.deadline < today ? "Project late" : "Project due soon",
      tone: project.deadline !== null && project.deadline < today ? "overdue" : "in_review",
      name: project.name,
      clientId: project.client_id,
      client: project.clients.name,
      date: project.deadline,
      detail: "",
    })),
  ];

  return (
    <Page>
      {isEmpty ? (
        <EmptyState title="Your workspace is empty">
          <p>Add your first client, or fill the workspace with example data to look around.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link to="/clients">Add a client</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/settings">Use example data</Link>
            </Button>
          </div>
        </EmptyState>
      ) : null}
      <SectionCards
        cards={[
          {
            label: "Active clients",
            value: String(stats.active_clients),
            note: "Companies you work with now",
          },
          {
            label: "Open deals",
            value: money(stats.open_deals_value),
            note: `${plural(stats.open_deals_count, "deal")} in progress`,
          },
          {
            label: "Projects in progress",
            value: String(stats.projects_in_progress),
            note: "Work under way",
          },
          {
            label: "Unpaid invoices",
            value: money(stats.unpaid_total),
            note: `${plural(stats.overdue_count, "invoice")} overdue`,
          },
        ]}
      />
      <ChartAreaInteractive data={stats.monthly} />
      <Card>
        <CardHeader>
          <CardTitle>Needs attention</CardTitle>
          <CardDescription>
            Overdue invoices and projects due in the next two weeks.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing needs your attention right now.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>What</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell>
                        <StatusBadge value={row.tone} label={row.kind} />
                      </TableCell>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell>
                        <Link
                          to="/clients/$id"
                          params={{ id: row.clientId }}
                          className="hover:underline"
                        >
                          {row.client}
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(row.date)}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.detail}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </Page>
  );
}
