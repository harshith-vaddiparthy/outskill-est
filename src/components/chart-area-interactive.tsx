import { format, parseISO } from "date-fns";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const chartConfig = {
  invoiced: { label: "Invoiced", color: "var(--chart-1)" },
  paid: { label: "Paid", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function ChartAreaInteractive({
  data,
}: {
  data: { month: string; invoiced: number; paid: number }[];
}) {
  const rows = data.map((row) => ({
    ...row,
    label: format(parseISO(`${row.month}-01`), "MMM"),
  }));
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Invoiced and paid</CardTitle>
        <CardDescription>Last 6 months</CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
          <AreaChart data={rows}>
            <defs>
              <linearGradient id="fillInvoiced" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-invoiced)" stopOpacity={0.5} />
                <stop offset="95%" stopColor="var(--color-invoiced)" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="fillPaid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-paid)" stopOpacity={0.5} />
                <stop offset="95%" stopColor="var(--color-paid)" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
            <Area
              isAnimationActive={false}
              dataKey="invoiced"
              type="monotone"
              fill="url(#fillInvoiced)"
              stroke="var(--color-invoiced)"
            />
            <Area
              isAnimationActive={false}
              dataKey="paid"
              type="monotone"
              fill="url(#fillPaid)"
              stroke="var(--color-paid)"
            />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
