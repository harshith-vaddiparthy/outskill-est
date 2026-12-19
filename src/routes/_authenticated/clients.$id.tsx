import { type ReactNode, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, PlusIcon } from "lucide-react";
import { z } from "zod";

import {
  DeleteDialog,
  type DeleteTarget,
  Page,
  RouteError,
  RouteNotFound,
  RowActions,
  StatusBadge,
} from "@/components/crm/bits";
import {
  ClientForm,
  ContactForm,
  DealForm,
  InvoiceForm,
  ProjectForm,
} from "@/components/crm/forms";
import { DealsTable, InvoicesTable, ProjectsTable } from "@/components/crm/tables";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CLIENT_STATUSES, labelFor } from "@/lib/crm";
import {
  type ContactRow,
  clientQuery,
  contactsQuery,
  dealsQuery,
  invoicesQuery,
  projectsQuery,
} from "@/lib/crm-queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/clients/$id")({
  head: () => pageHead("Client", "A client's contacts, deals, projects and invoices."),
  loader: async ({ context, params }) => {
    if (!z.uuid().safeParse(params.id).success) throw notFound();
    const queryClient = context.queryClient;
    await Promise.all([
      queryClient.ensureQueryData(clientQuery(params.id)),
      queryClient.ensureQueryData(contactsQuery(params.id)),
      queryClient.ensureQueryData(dealsQuery(params.id)),
      queryClient.ensureQueryData(projectsQuery({ clientId: params.id })),
      queryClient.ensureQueryData(invoicesQuery(params.id)),
    ]);
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ClientPage,
});

type Adding = "client" | "contact" | "deal" | "project" | "invoice" | null;

function Section({
  title,
  addLabel,
  onAdd,
  empty,
  children,
}: {
  title: string;
  addLabel: string;
  onAdd: () => void;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{title}</CardTitle>
        <Button variant="outline" size="sm" onClick={onAdd}>
          <PlusIcon />
          {addLabel}
        </Button>
      </CardHeader>
      <CardContent>
        {empty ? <p className="text-sm text-muted-foreground">Nothing here yet.</p> : children}
      </CardContent>
    </Card>
  );
}

function ClientPage() {
  const { id } = Route.useParams();
  const navigate = Route.useNavigate();
  const { data: client } = useSuspenseQuery(clientQuery(id));
  const { data: contacts } = useSuspenseQuery(contactsQuery(id));
  const { data: deals } = useSuspenseQuery(dealsQuery(id));
  const { data: projects } = useSuspenseQuery(projectsQuery({ clientId: id }));
  const { data: invoices } = useSuspenseQuery(invoicesQuery(id));
  const [adding, setAdding] = useState<Adding>(null);
  const [editingContact, setEditingContact] = useState<ContactRow | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const close = () => setAdding(null);

  return (
    <Page>
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/clients">
            <ArrowLeftIcon />
            All clients
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">{client.name}</h2>
            <StatusBadge value={client.status} label={labelFor(CLIENT_STATUSES, client.status)} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {[client.industry, client.website].filter(Boolean).join(" · ") || "No details yet"}
          </p>
          {client.notes ? <p className="mt-3 max-w-2xl text-sm">{client.notes}</p> : null}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setAdding("client")}>
            Edit client
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              setDeleting({
                table: "clients",
                id: client.id,
                label: client.name,
                note: "Its contacts, deals, projects and invoices are deleted too. This cannot be undone.",
              })
            }
          >
            Delete
          </Button>
        </div>
      </div>

      <Section
        title="Contacts"
        addLabel="Add contact"
        onAdd={() => setAdding("contact")}
        empty={contacts.length === 0}
      >
        <ul className="divide-y rounded-lg border">
          {contacts.map((contact) => (
            <li
              key={contact.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {contact.name}
                  {contact.role ? (
                    <span className="font-normal text-muted-foreground"> · {contact.role}</span>
                  ) : null}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {[contact.email, contact.phone].filter(Boolean).join(" · ") ||
                    "No contact details"}
                </p>
              </div>
              <RowActions
                label={contact.name}
                onEdit={() => setEditingContact(contact)}
                onDelete={() =>
                  setDeleting({ table: "contacts", id: contact.id, label: contact.name })
                }
              />
            </li>
          ))}
        </ul>
      </Section>
      <Section
        title="Deals"
        addLabel="Add deal"
        onAdd={() => setAdding("deal")}
        empty={deals.length === 0}
      >
        <DealsTable rows={deals} />
      </Section>
      <Section
        title="Projects"
        addLabel="Add project"
        onAdd={() => setAdding("project")}
        empty={projects.length === 0}
      >
        <ProjectsTable rows={projects} showClient={false} />
      </Section>
      <Section
        title="Invoices"
        addLabel="Add invoice"
        onAdd={() => setAdding("invoice")}
        empty={invoices.length === 0}
      >
        <InvoicesTable rows={invoices} showClient={false} />
      </Section>

      {adding === "client" ? <ClientForm client={client} onClose={close} /> : null}
      {adding === "contact" ? <ContactForm clientId={id} contact={null} onClose={close} /> : null}
      {editingContact ? (
        <ContactForm
          clientId={id}
          contact={editingContact}
          onClose={() => setEditingContact(null)}
        />
      ) : null}
      {adding === "deal" ? <DealForm deal={null} defaultClientId={id} onClose={close} /> : null}
      {adding === "project" ? (
        <ProjectForm project={null} defaultClientId={id} onClose={close} />
      ) : null}
      {adding === "invoice" ? (
        <InvoiceForm invoice={null} defaultClientId={id} onClose={close} />
      ) : null}
      <DeleteDialog
        target={deleting}
        onClose={() => setDeleting(null)}
        afterDelete={async (target) => {
          if (target.table === "clients") await navigate({ to: "/clients" });
        }}
      />
    </Page>
  );
}
