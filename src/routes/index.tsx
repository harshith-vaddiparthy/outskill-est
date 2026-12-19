import { createFileRoute, Link } from "@tanstack/react-router";
import { FolderIcon, ReceiptTextIcon, TargetIcon, UsersIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "The CRM for design studios",
      "Keep clients, leads, projects and invoices in one clean dashboard built for creative studios.",
    ),
  component: Index,
});

const FEATURES = [
  { icon: UsersIcon, title: "Clients", text: "Every company and the people you talk to there." },
  { icon: TargetIcon, title: "Leads & Deals", text: "Move enquiries from first hello to signed." },
  { icon: FolderIcon, title: "Projects", text: "Status, deadlines and budgets at a glance." },
  { icon: ReceiptTextIcon, title: "Invoices", text: "See what is billed, paid and overdue." },
];

function Index() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">Studiodesk</span>
        <Button asChild variant="ghost">
          <Link to="/auth">Sign in</Link>
        </Button>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-14 px-6 py-12">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-primary">
            For design studios and creative agencies
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Run your studio from one calm dashboard.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Clients, leads, projects and invoices in one place, without the clutter of a big sales
            tool.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/auth" search={{ mode: "signup" }}>
                Create your studio
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/auth">Sign in</Link>
            </Button>
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="rounded-xl border bg-card p-5">
              <feature.icon className="size-5 text-primary" />
              <h2 className="mt-3 font-medium">{feature.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
