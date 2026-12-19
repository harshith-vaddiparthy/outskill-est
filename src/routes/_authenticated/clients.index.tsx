import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PlusIcon, SearchIcon } from "lucide-react";

import {
  DeleteDialog,
  type DeleteTarget,
  EmptyState,
  Page,
  PageHeader,
  RouteError,
  RouteNotFound,
  RowActions,
  StatusBadge,
} from "@/components/crm/bits";
import { ClientForm } from "@/components/crm/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CLIENT_STATUSES, labelFor } from "@/lib/crm";
import { type ClientRow, clientsQuery } from "@/lib/crm-queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/clients/")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q !== "" ? { q } : {};
  },
  loaderDeps: ({ search }) => ({ q: search.q }),
  head: () => pageHead("Clients", "The companies your studio works with."),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(clientsQuery(deps.q)),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ClientsPage,
});

function ClientsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(search.q ?? "");
  const { data } = useQuery({ ...clientsQuery(search.q), placeholderData: keepPreviousData });
  const clients = data ?? [];
  const [editing, setEditing] = useState<ClientRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const q = text.trim();
      void navigate({ to: ".", search: q ? { q } : {}, replace: true });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [text, navigate]);

  return (
    <Page>
      <PageHeader title="Clients" description="The companies you work with.">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search clients"
            placeholder="Search clients"
            className="w-56 pl-8"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <Button onClick={() => setEditing("new")}>
          <PlusIcon />
          New client
        </Button>
      </PageHeader>
      {clients.length === 0 ? (
        <EmptyState title={search.q ? "No clients match your search" : "No clients yet"}>
          {search.q ? null : <p>Add the first company you work with.</p>}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell className="font-medium">
                    <Link to="/clients/$id" params={{ id: client.id }} className="hover:underline">
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell>{client.industry || "—"}</TableCell>
                  <TableCell>{client.website || "—"}</TableCell>
                  <TableCell>
                    <StatusBadge
                      value={client.status}
                      label={labelFor(CLIENT_STATUSES, client.status)}
                    />
                  </TableCell>
                  <TableCell>
                    <RowActions
                      label={client.name}
                      onEdit={() => setEditing(client)}
                      onDelete={() =>
                        setDeleting({
                          table: "clients",
                          id: client.id,
                          label: client.name,
                          note: "Its contacts, deals, projects and invoices are deleted too. This cannot be undone.",
                        })
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {editing ? (
        <ClientForm client={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
      <DeleteDialog target={deleting} onClose={() => setDeleting(null)} />
    </Page>
  );
}
