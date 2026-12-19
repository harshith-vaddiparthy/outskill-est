import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { PlusIcon } from "lucide-react";

import {
  DeleteDialog,
  type DeleteTarget,
  Page,
  PageHeader,
  RouteError,
  RouteNotFound,
  RowActions,
} from "@/components/crm/bits";
import { DealForm } from "@/components/crm/forms";
import { useCurrency } from "@/components/crm/tables";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { DEAL_STAGES, formatDate, formatMoney, openDealsTotal } from "@/lib/crm";
import { ok, useCrmMutation } from "@/lib/crm-mutations";
import { type DealRow, dealsQuery } from "@/lib/crm-queries";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/deals")({
  head: () => pageHead("Leads & Deals", "Track enquiries from first contact to won or lost."),
  loader: ({ context }) => context.queryClient.ensureQueryData(dealsQuery()),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: DealsPage,
});

type Move = { id: string; stage: string };

function DealCard({
  deal,
  currency,
  onMove,
  onEdit,
  onDelete,
}: {
  deal: DealRow;
  currency: string;
  onMove: (move: Move) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: deal.id,
  });
  return (
    <li>
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        role="group"
        aria-label={deal.title}
        style={
          transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined
        }
        className={cn(
          "cursor-grab touch-none rounded-lg border bg-card p-3 shadow-xs",
          isDragging && "relative z-10 cursor-grabbing shadow-lg",
        )}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-medium">{deal.title}</p>
            <p className="truncate text-xs text-muted-foreground">{deal.clients.name}</p>
          </div>
          <RowActions label={deal.title} onEdit={onEdit} onDelete={onDelete}>
            <DropdownMenuLabel>Move to</DropdownMenuLabel>
            {DEAL_STAGES.filter((stage) => stage.value !== deal.stage).map((stage) => (
              <DropdownMenuItem
                key={stage.value}
                onSelect={() => onMove({ id: deal.id, stage: stage.value })}
              >
                {stage.label}
              </DropdownMenuItem>
            ))}
          </RowActions>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium tabular-nums">{formatMoney(deal.value, currency)}</span>
          <span className="text-muted-foreground">{formatDate(deal.expected_close_date)}</span>
        </div>
      </div>
    </li>
  );
}

function StageColumn({
  stage,
  label,
  deals,
  currency,
  onMove,
  onEdit,
  onDelete,
}: {
  stage: string;
  label: string;
  deals: DealRow[];
  currency: string;
  onMove: (move: Move) => void;
  onEdit: (deal: DealRow) => void;
  onDelete: (deal: DealRow) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((sum, deal) => sum + deal.value, 0);
  return (
    <section
      ref={setNodeRef}
      aria-label={label}
      className={cn(
        "flex min-h-40 flex-col gap-3 rounded-xl bg-muted/50 p-3 transition-colors",
        isOver && "bg-primary/10",
      )}
    >
      <header className="flex items-baseline justify-between gap-2 px-1">
        <h3 className="whitespace-nowrap text-sm font-medium">
          {label} <span className="text-muted-foreground">{deals.length}</span>
        </h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatMoney(total, currency)}
        </span>
      </header>
      <ul className="flex flex-col gap-2">
        {deals.map((deal) => (
          <DealCard
            key={deal.id}
            deal={deal}
            currency={currency}
            onMove={onMove}
            onEdit={() => onEdit(deal)}
            onDelete={() => onDelete(deal)}
          />
        ))}
      </ul>
    </section>
  );
}

function DealsPage() {
  const currency = useCurrency();
  const { data: deals } = useSuspenseQuery(dealsQuery());
  const [editing, setEditing] = useState<DealRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const move = useCrmMutation(async ({ id, stage }: Move) => {
    await ok(supabase.from("deals").update({ stage }).eq("id", id));
  }, "Deal moved");

  function onDragEnd(event: DragEndEvent) {
    if (!event.over) return;
    const id = String(event.active.id);
    const stage = String(event.over.id);
    const deal = deals.find((item) => item.id === id);
    if (deal && deal.stage !== stage) move.mutate({ id, stage });
  }

  return (
    <Page>
      <PageHeader
        title="Leads & Deals"
        description={`Open pipeline: ${formatMoney(openDealsTotal(deals), currency)}`}
      >
        <Button onClick={() => setEditing("new")}>
          <PlusIcon />
          New deal
        </Button>
      </PageHeader>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid grid-flow-col auto-cols-[minmax(11rem,1fr)] gap-3 overflow-x-auto pb-2">
          {DEAL_STAGES.map((stage) => (
            <StageColumn
              key={stage.value}
              stage={stage.value}
              label={stage.label}
              deals={deals.filter((deal) => deal.stage === stage.value)}
              currency={currency}
              onMove={(input) => move.mutate(input)}
              onEdit={setEditing}
              onDelete={(deal) => setDeleting({ table: "deals", id: deal.id, label: deal.title })}
            />
          ))}
        </div>
      </DndContext>
      {editing ? (
        <DealForm
          deal={editing === "new" ? null : editing}
          defaultClientId=""
          onClose={() => setEditing(null)}
        />
      ) : null}
      <DeleteDialog target={deleting} onClose={() => setDeleting(null)} />
    </Page>
  );
}
