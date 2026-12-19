import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";

import { EmptyState, Page, PageHeader, RouteError, RouteNotFound } from "@/components/crm/bits";
import { InvoiceForm } from "@/components/crm/forms";
import { InvoicesTable, useCurrency } from "@/components/crm/tables";
import { Button } from "@/components/ui/button";
import { formatMoney, unpaidInvoiceTotal } from "@/lib/crm";
import { invoicesQuery } from "@/lib/crm-queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/invoices")({
  head: () => pageHead("Invoices", "What each client has been billed and what is paid or overdue."),
  loader: ({ context }) => context.queryClient.ensureQueryData(invoicesQuery()),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: InvoicesPage,
});

function InvoicesPage() {
  const currency = useCurrency();
  const { data: invoices } = useSuspenseQuery(invoicesQuery());
  const [adding, setAdding] = useState(false);
  return (
    <Page>
      <PageHeader
        title="Invoices"
        description={`Waiting to be paid: ${formatMoney(unpaidInvoiceTotal(invoices), currency)}`}
      >
        <Button onClick={() => setAdding(true)}>
          <PlusIcon />
          New invoice
        </Button>
      </PageHeader>
      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet">
          <p>Record an invoice once you have a client.</p>
        </EmptyState>
      ) : (
        <InvoicesTable rows={invoices} showClient />
      )}
      {adding ? (
        <InvoiceForm invoice={null} defaultClientId="" onClose={() => setAdding(false)} />
      ) : null}
    </Page>
  );
}
