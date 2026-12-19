import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export type SectionCard = { label: string; value: string; note: string };

export function SectionCards({ cards }: { cards: SectionCard[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {cards.map((card) => (
        <Card
          key={card.label}
          className="@container/card bg-linear-to-t from-primary/5 to-card shadow-xs dark:bg-card"
        >
          <CardHeader>
            <CardDescription>{card.label}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {card.value}
            </CardTitle>
          </CardHeader>
          <CardFooter className="text-sm text-muted-foreground">{card.note}</CardFooter>
        </Card>
      ))}
    </div>
  );
}
