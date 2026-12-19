import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { DeleteDialog, type DeleteTarget, RowActions, StatusBadge } from "@/components/crm/bits";
import { DealForm, InvoiceForm, ProjectForm } from "@/components/crm/forms";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import {
  DEAL_STAGES,
  PROJECT_STATUSES,
  formatDate,
  formatMoney,
  invoiceDisplayStatus,
  labelFor,
  todayISO,
} from "@/lib/crm";
import { ok, useCrmMutation } from "@/lib/crm-mutations";
import { type DealRow, type InvoiceRow, type ProjectRow, profileQuery } from "@/lib/crm-queries";

export function useCurrency(): string {
  return useSuspenseQuery(profileQuery).data.currency;
}

function ClientCell({ id, name }: { id: string; name: string }) {
  return (
    <Link to="/clients/$id" params={{ id }} className="hover:underline">
      {name}
    </Link>
  );
}

const INVOICE_LABELS = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
];

export function ProjectsTable({ rows, showClient }: { rows: ProjectRow[]; showClient: boolean }) {
  const currency = useCurrency();
  const [editing, setEditing] = useState<ProjectRow | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project</TableHead>
            {showClient ? <TableHead>Client</TableHead> : null}
            <TableHead>Status</TableHead>
            <TableHead>Start</TableHead>
            <TableHead>Deadline</TableHead>
            <TableHead className="text-right">Budget</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((project) => (
            <TableRow key={project.id}>
              <TableCell className="font-medium">{project.name}</TableCell>
              {showClient ? (
                <TableCell>
                  <ClientCell id={project.client_id} name={project.clients.name} />
                </TableCell>
              ) : null}
              <TableCell>
                <StatusBadge
                  value={project.status}
                  label={labelFor(PROJECT_STATUSES, project.status)}
                />
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(project.start_date)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(project.deadline)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatMoney(project.budget, currency)}
              </TableCell>
              <TableCell>
                <RowActions
                  label={project.name}
                  onEdit={() => setEditing(project)}
                  onDelete={() =>
                    setDeleting({ table: "projects", id: project.id, label: project.name })
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {editing ? (
        <ProjectForm project={editing} defaultClientId="" onClose={() => setEditing(null)} />
      ) : null}
      <DeleteDialog target={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}

export function InvoicesTable({ rows, showClient }: { rows: InvoiceRow[]; showClient: boolean }) {
  const currency = useCurrency();
  const [today] = useState(todayISO);
  const [editing, setEditing] = useState<InvoiceRow | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const markPaid = useCrmMutation(async (id: string) => {
    await ok(
      supabase.from("invoices").update({ status: "paid", paid_at: todayISO() }).eq("id", id),
    );
  }, "Invoice marked as paid");
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            {showClient ? <TableHead>Client</TableHead> : null}
            <TableHead>Project</TableHead>
            <TableHead>Issued</TableHead>
            <TableHead>Due</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((invoice) => {
            const status = invoiceDisplayStatus(invoice, today);
            return (
              <TableRow key={invoice.id}>
                <TableCell className="font-medium">{invoice.number}</TableCell>
                {showClient ? (
                  <TableCell>
                    <ClientCell id={invoice.client_id} name={invoice.clients.name} />
                  </TableCell>
                ) : null}
                <TableCell>{invoice.projects?.name ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatDate(invoice.issue_date)}
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(invoice.due_date)}</TableCell>
                <TableCell>
                  <StatusBadge value={status} label={labelFor(INVOICE_LABELS, status)} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney(invoice.amount, currency)}
                </TableCell>
                <TableCell>
                  <RowActions
                    label={invoice.number}
                    onEdit={() => setEditing(invoice)}
                    onDelete={() =>
                      setDeleting({ table: "invoices", id: invoice.id, label: invoice.number })
                    }
                  >
                    {invoice.status === "paid" ? null : (
                      <DropdownMenuItem onSelect={() => markPaid.mutate(invoice.id)}>
                        Mark as paid
                      </DropdownMenuItem>
                    )}
                  </RowActions>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {editing ? (
        <InvoiceForm invoice={editing} defaultClientId="" onClose={() => setEditing(null)} />
      ) : null}
      <DeleteDialog target={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}

export function DealsTable({ rows }: { rows: DealRow[] }) {
  const currency = useCurrency();
  const [editing, setEditing] = useState<DealRow | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Deal</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead>Expected close</TableHead>
            <TableHead className="text-right">Value</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((deal) => (
            <TableRow key={deal.id}>
              <TableCell className="font-medium">{deal.title}</TableCell>
              <TableCell>
                <StatusBadge value={deal.stage} label={labelFor(DEAL_STAGES, deal.stage)} />
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDate(deal.expected_close_date)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatMoney(deal.value, currency)}
              </TableCell>
              <TableCell>
                <RowActions
                  label={deal.title}
                  onEdit={() => setEditing(deal)}
                  onDelete={() => setDeleting({ table: "deals", id: deal.id, label: deal.title })}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {editing ? (
        <DealForm deal={editing} defaultClientId="" onClose={() => setEditing(null)} />
      ) : null}
      <DeleteDialog target={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
