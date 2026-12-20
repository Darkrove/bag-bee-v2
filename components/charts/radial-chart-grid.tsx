"use client";

import { TrendingUp } from "lucide-react";
import { PolarGrid, RadialBar, RadialBarChart } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { getStoreDateString } from "@/lib/store-date";
import React from "react";

const chartConfig = {
  transactions: {
    label: "Transactions",
  },
  online: {
    label: "Online",
    color: "hsl(var(--chart-1))",
  },
  cash: {
    label: "Cash",
    color: "hsl(var(--chart-2))",
  },
  card: {
    label: "Card",
    color: "hsl(var(--chart-3))",
  },
} satisfies ChartConfig;

export function RadialChartGrid({
  card,
  cash,
  online,
}: {
  card: number;
  cash: number;
  online: number;
}) {
  const chartData = React.useMemo(() => {
    return [
      { mode: "online", transactions: online, fill: "var(--color-online)" },
      { mode: "cash", transactions: cash, fill: "var(--color-cash)" },
      { mode: "card", transactions: card, fill: "var(--color-card)" },
    ];
  }, [card, cash, online]);
  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Amount Breakdown</CardTitle>
          <CardDescription>by Payment Method</CardDescription>
        </div>
        {/* {isOnlineHigher ? <TrendingUp className="size-4 text-green-500" /> : <TrendingDown className="size-4 text-red-500" />} */}
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[250px]"
        >
          <RadialBarChart data={chartData} innerRadius={30} outerRadius={100}>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel nameKey="mode" />}
            />
            <PolarGrid gridType="circle" />
            <RadialBar dataKey="transactions" />
          </RadialBarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col gap-2 text-sm">
        <div className="flex items-center gap-2 font-medium leading-none">
          Trending up by 5.2% this month <TrendingUp className="size-4" />
        </div>
        <div className="leading-none text-muted-foreground">
          Showing total transaction for the year {getStoreDateString().slice(0, 4)}
        </div>
      </CardFooter>
    </Card>
  );
}
