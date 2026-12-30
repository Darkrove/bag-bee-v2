"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check, Copy, MessageCircle, Printer } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RangeFilter({
  preset,
  from,
  to,
}: {
  preset: string;
  from: string;
  to: string;
}) {
  const presets = [
    ["today", "Today"],
    ["week", "7 days"],
    ["month", "This month"],
    ["year", "This year"],
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {presets.map(([value, label]) => (
          <Link
            key={value}
            href={`/dashboard/charts?range=${value}`}
            className={buttonVariants({
              size: "sm",
              variant: preset === value ? "default" : "outline",
            })}
          >
            {label}
          </Link>
        ))}
      </div>
      <form
        action="/dashboard/charts"
        className="flex min-w-0 flex-wrap items-end gap-2"
      >
        <input type="hidden" name="range" value="custom" />
        <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
          From
          <Input type="date" name="from" defaultValue={from} className="w-40 max-w-full" />
        </label>
        <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
          To
          <Input type="date" name="to" defaultValue={to} className="w-40 max-w-full" />
        </label>
        <Button type="submit" size="sm" variant="secondary">
          Apply custom range
        </Button>
      </form>
    </div>
  );
}

export function TrendChart({
  data,
}: {
  data: { label: string; sales: number; profit: number; bills: number }[];
}) {
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11 }}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            width={56}
            tickFormatter={(value: number) =>
              value >= 100000
                ? `₹${(value / 100000).toFixed(1)}L`
                : value >= 1000
                  ? `₹${Math.round(value / 1000)}k`
                  : `₹${value}`
            }
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              `₹${Number(value).toLocaleString("en-IN")}`,
              name,
            ]}
          />
          <Bar dataKey="sales" name="Sales" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
          <Area
            type="monotone"
            dataKey="profit"
            name="Profit"
            stroke="hsl(var(--chart-1))"
            fill="hsl(var(--chart-1))"
            fillOpacity={0.18}
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DayEndActions({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check className="mr-2 size-4" /> : <Copy className="mr-2 size-4" />}
        {copied ? "Copied" : "Copy report"}
      </Button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ size: "sm", variant: "outline" })}
      >
        <MessageCircle className="mr-2 size-4" />
        WhatsApp share
      </a>
      <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
        <Printer className="mr-2 size-4" />
        Print
      </Button>
    </div>
  );
}

export function Heatmap({ data, max }: { data: number[][]; max: number }) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hours = Array.from({ length: 14 }, (_, index) => index + 9); // 9 AM - 10 PM
  return (
    <div className="min-w-0 overflow-x-auto">
      <div className="min-w-[560px]">
        <div className="grid grid-cols-[44px_repeat(14,minmax(0,1fr))] gap-1 text-[10px] text-muted-foreground">
          <span />
          {hours.map((hour) => (
            <span key={hour} className="text-center">
              {hour > 12 ? `${hour - 12}p` : hour === 12 ? "12p" : `${hour}a`}
            </span>
          ))}
          {days.map((day, dow) => (
            <Fragment key={day}>
              <span className="flex items-center font-medium">
                {day}
              </span>
              {hours.map((hour) => {
                const value = data[dow]?.[hour] ?? 0;
                const intensity = max === 0 ? 0 : value / max;
                return (
                  <div
                    key={`${day}-${hour}`}
                    title={`${day} ${hour}:00 - ${value} bills`}
                    className={cn(
                      "flex h-7 items-center justify-center rounded text-[10px]",
                      value === 0 && "bg-muted/50 text-muted-foreground",
                    )}
                    style={
                      value > 0
                        ? {
                            backgroundColor: `hsl(var(--chart-2) / ${0.18 + intensity * 0.82})`,
                            color: intensity > 0.55 ? "white" : undefined,
                          }
                        : undefined
                    }
                  >
                    {value > 0 ? value : ""}
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
