import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";

import {
  EmptyState,
  OptionSelect,
  Page,
  PageHeader,
  RouteError,
  RouteNotFound,
} from "@/components/crm/bits";
import { ProjectForm } from "@/components/crm/forms";
import { ProjectsTable } from "@/components/crm/tables";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUSES } from "@/lib/crm";
import { projectsQuery } from "@/lib/crm-queries";
import { pageHead } from "@/lib/head";

const ALL = "all";
const FILTERS = [{ value: ALL, label: "All statuses" }, ...PROJECT_STATUSES];

export const Route = createFileRoute("/_authenticated/projects")({
  validateSearch: (search: Record<string, unknown>): { status?: string } => {
    const status = search["status"];
    return typeof status === "string" && status !== "" ? { status } : {};
  },
  loaderDeps: ({ search }) => ({ status: search.status }),
  head: () =>
    pageHead("Projects", "Your studio's design work, with status, deadlines and budgets."),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(projectsQuery({ status: deps.status })),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProjectsPage,
});

function ProjectsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const known = PROJECT_STATUSES.some((status) => status.value === search.status);
  const { data: projects } = useSuspenseQuery(projectsQuery({ status: search.status }));
  const [adding, setAdding] = useState(false);
  return (
    <Page>
      <PageHeader title="Projects" description="Ongoing design work for each client.">
        <OptionSelect
          id="project-filter"
          className="w-44"
          value={known && search.status ? search.status : ALL}
          onChange={(value) =>
            void navigate({ to: ".", search: value === ALL ? {} : { status: value } })
          }
          options={FILTERS}
          placeholder="All statuses"
        />
        <Button onClick={() => setAdding(true)}>
          <PlusIcon />
          New project
        </Button>
      </PageHeader>
      {projects.length === 0 ? (
        <EmptyState title={search.status ? "No projects with this status" : "No projects yet"}>
          {search.status ? null : <p>Add a project once you have a client.</p>}
        </EmptyState>
      ) : (
        <ProjectsTable rows={projects} showClient />
      )}
      {adding ? (
        <ProjectForm project={null} defaultClientId="" onClose={() => setAdding(false)} />
      ) : null}
    </Page>
  );
}
