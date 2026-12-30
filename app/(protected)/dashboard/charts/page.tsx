import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Download } from "lucide-react";

import { constructMetadata } from "@/lib/utils";
import {
  formatINR,
  getAnalytics,
  getDayEndReport,
  resolveAnalyticsRange,
} from "@/lib/analytics";
import { getStoreDateString } from "@/lib/store-date";
import { DashboardHeader } from "@/components/dashboard/header";
import { PieChartDonut } from "@/components/charts/pie-chart";
import { RadialChartGrid } from "@/components/charts/radial-chart-grid";
import {
  DayEndActions,
  Heatmap,
  RangeFilter,
  TrendChart,
} from "@/components/analytics/analytics-client";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata = constructMetadata({
  title: "Analytics | Famous Bag",
  description: "Sales, profit, dealer, warranty and delivery analytics.",
});

export const dynamic = "force-dynamic";

function Change({ value }: { value: number | null }) {
  if (value === null)
    return <span className="text-xs text-muted-foreground">vs previous period: new</span>;
  const up = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${up ? "text-emerald-600" : "text-red-600"}`}
    >
      {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {Math.abs(value).toFixed(1)}% vs previous period
    </span>
  );
}

function Section({
  title,
  description,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`min-w-0 ${className}`}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="min-w-0">{children}</CardContent>
    </Card>
  );
}

function Leaderboard({
  rows,
}: {
  rows: {
    name: string;
    sales: number;
    profit: number;
    margin: number;
    share: number;
    units: number;
  }[];
}) {
  if (!rows.length)
    return <p className="text-sm text-muted-foreground">No sales in this range.</p>;
  const max = Math.max(...rows.map((row) => row.sales), 1);
  return (
    <div className="grid min-w-0 gap-3">
      {rows.map((row) => (
        <div key={row.name} className="min-w-0">
          <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">{row.name}</span>
            <span className="shrink-0 font-semibold">{formatINR(row.sales)}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(2, (row.sales / max) * 100)}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Profit {formatINR(row.profit)} · Margin {row.margin.toFixed(1)}% · Share{" "}
            {row.share.toFixed(1)}% · {row.units} units
          </p>
        </div>
      ))}
    </div>
  );
}

function phoneForWhatsApp(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

export default async function ChartsPage({
  searchParams,
}: {
  searchParams: {
    range?: string;
    from?: string;
    to?: string;
    day?: string;
    warranty?: string;
  };
}) {
  const range = resolveAnalyticsRange(searchParams);
  const warrantyDays = searchParams.warranty === "90" ? 90 : 30;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? "")
    ? (searchParams.day as string)
    : getStoreDateString();

  const [data, dayEnd] = await Promise.all([
    getAnalytics(range, warrantyDays),
    getDayEndReport(day),
  ]);

  const paymentByMode = new Map(data.payments.map((row) => [row.mode.toLowerCase(), row]));
  const dayEndText = [
    `Famous Bag House - Day-end report (${day})`,
    `Total sales: ${formatINR(dayEnd.totals.sales)} (${dayEnd.totals.transactions} bills)`,
    `Profit: ${formatINR(dayEnd.totals.profit)}`,
    ...dayEnd.modes.map(
      (mode) =>
        `${mode.mode.charAt(0).toUpperCase()}${mode.mode.slice(1)}: ${formatINR(mode.sales)} (${mode.bills} bills)`,
    ),
    `Pending deliveries: ${dayEnd.pendingCount}`,
  ].join("\n");

  const kpiCards = [
    { label: "Sales", value: formatINR(data.kpis.current.sales), change: data.kpis.change.sales },
    { label: "Profit", value: formatINR(data.kpis.current.profit), change: data.kpis.change.profit },
    {
      label: "Transactions",
      value: data.kpis.current.transactions.toLocaleString("en-IN"),
      change: data.kpis.change.transactions,
    },
    {
      label: "Avg ticket",
      value: formatINR(data.kpis.current.avgTicket),
      change: data.kpis.change.avgTicket,
    },
  ];

  return (
    <>
      <DashboardHeader
        heading="Analytics"
        text={`Sales and shop operations from ${range.from} to ${range.to}.`}
      />
      <div className="grid min-w-0 gap-5">
        <Section title="Date range" description="KPIs compare with the previous period of the same length.">
          <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <RangeFilter preset={range.preset} from={range.from} to={range.to} />
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["invoices", "Invoices CSV"],
                  ["customers", "Customers CSV"],
                  ["dealers", "Dealer ledger CSV"],
                ] as const
              ).map(([type, label]) => (
                <a
                  key={type}
                  href={`/api/export?type=${type}&from=${range.from}&to=${range.to}`}
                  className={buttonVariants({ size: "sm", variant: "outline" })}
                >
                  <Download className="mr-2 size-4" />
                  {label}
                </a>
              ))}
            </div>
          </div>
        </Section>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
          {kpiCards.map((card) => (
            <Card key={card.label} className="min-w-0">
              <CardHeader className="pb-2">
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="text-2xl">{card.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <Change value={card.change} />
              </CardContent>
            </Card>
          ))}
        </div>

        {data.flaggedItems > 0 && (
          <div className="flex min-w-0 gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold">
                {data.flaggedItems} item{data.flaggedItems === 1 ? "" : "s"} with profit ₹0 or less
              </p>
              <p className="text-amber-800 dark:text-amber-200">
                Possible purchase-code entry mistakes. Recent:{" "}
                {data.flaggedExamples
                  .map(
                    (item) =>
                      `#${item.invoiceId} ${item.productCategory} (${item.dealerCode}/${item.code}, ${formatINR(item.price)}, profit ${formatINR(item.profit)})`,
                  )
                  .join("; ")}
              </p>
            </div>
          </div>
        )}

        <Section
          title="Sales and profit trend"
          description={`Grouped by ${data.bucket}. Bars are sales, the line/area is profit.`}
        >
          <TrendChart data={data.trend} />
        </Section>

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2 [&>*]:min-w-0">
          <Section title="Category leaderboard" description="Sales, profit, margin, share and units.">
            <Leaderboard rows={data.categories} />
          </Section>
          <Section title="Dealer leaderboard" description="Which dealer earns, and where margin leaks.">
            <Leaderboard rows={data.dealers} />
          </Section>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4 [&>*]:min-w-0">
          <PieChartDonut
            card={paymentByMode.get("card")?.bills ?? 0}
            cash={paymentByMode.get("cash")?.bills ?? 0}
            online={paymentByMode.get("online")?.bills ?? 0}
          />
          <RadialChartGrid
            card={paymentByMode.get("card")?.sales ?? 0}
            cash={paymentByMode.get("cash")?.sales ?? 0}
            online={paymentByMode.get("online")?.sales ?? 0}
          />
          <Section title="Payment mix" description="Including cheque and any other mode.">
            <div className="grid gap-2 text-sm">
              {data.payments.length ? (
                data.payments.map((row) => (
                  <div key={row.mode} className="flex justify-between gap-3">
                    <span className="capitalize">{row.mode}</span>
                    <span className="text-right">
                      <strong>{formatINR(row.sales)}</strong>
                      <span className="block text-xs text-muted-foreground">
                        {row.bills} bills · avg {formatINR(row.avgTicket)}
                      </span>
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">No payments in this range.</p>
              )}
            </div>
          </Section>
          <Section title="Basket stats" description="How much each bill carries.">
            <dl className="grid gap-3 text-sm">
              <div className="flex justify-between"><dt>Item lines / bill</dt><dd className="font-semibold">{data.basket.itemsPerBill.toFixed(2)}</dd></div>
              <div className="flex justify-between"><dt>Quantity / bill</dt><dd className="font-semibold">{data.basket.quantityPerBill.toFixed(2)}</dd></div>
              <div className="flex justify-between"><dt>Total item lines</dt><dd className="font-semibold">{data.basket.itemLines.toLocaleString("en-IN")}</dd></div>
              <div className="flex justify-between"><dt>Total quantity</dt><dd className="font-semibold">{data.kpis.current.quantity.toLocaleString("en-IN")}</dd></div>
            </dl>
          </Section>
        </div>

        <Section title="Peak hours" description="Bills by weekday and hour (9 AM to 10 PM, shop time).">
          <Heatmap data={data.heatmap} max={data.heatMax} />
        </Section>

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2 [&>*]:min-w-0">
          <Section title="Day-end closing report" description="Cash tally for one day. Print, copy or share on WhatsApp.">
            <form action="/dashboard/charts" className="mb-4 flex flex-wrap items-end gap-2 print:hidden">
              <input type="hidden" name="range" value={range.preset} />
              <input type="hidden" name="from" value={range.from} />
              <input type="hidden" name="to" value={range.to} />
              <label className="grid gap-1 text-xs text-muted-foreground">
                Day
                <Input type="date" name="day" defaultValue={day} className="w-44 max-w-full" />
              </label>
              <Button type="submit" size="sm" variant="secondary">Show day</Button>
            </form>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between text-base"><span>Total sales</span><strong>{formatINR(dayEnd.totals.sales)}</strong></div>
              <div className="flex justify-between"><span>Profit</span><strong>{formatINR(dayEnd.totals.profit)}</strong></div>
              <div className="flex justify-between"><span>Bills</span><strong>{dayEnd.totals.transactions}</strong></div>
              {dayEnd.modes.map((mode) => (
                <div key={mode.mode} className="flex justify-between capitalize">
                  <span>{mode.mode}</span>
                  <span>{formatINR(mode.sales)} <span className="text-muted-foreground">({mode.bills})</span></span>
                </div>
              ))}
              <div className="flex justify-between"><span>Pending deliveries</span><strong>{dayEnd.pendingCount}</strong></div>
            </div>
            <div className="mt-4">
              <DayEndActions text={dayEndText} />
            </div>
          </Section>

          <Section
            title="Dealer dues"
            description={`Total payable ${formatINR(data.totalDealerPayable)} across dealers with a balance.`}
          >
            {data.dealerDues.length ? (
              <div className="grid max-h-96 gap-3 overflow-y-auto pr-1 text-sm">
                {data.dealerDues.map((dealer) => (
                  <div key={dealer.id} className="flex min-w-0 justify-between gap-3 border-b pb-2 last:border-0">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{dealer.name}</span>
                      <span className="text-xs text-muted-foreground">
                        Billed {formatINR(dealer.billed)} · Paid {formatINR(dealer.paid)}
                        {dealer.oldestBill
                          ? ` · Oldest bill ${getStoreDateString(dealer.oldestBill)}`
                          : ""}
                      </span>
                    </span>
                    <strong className={dealer.balance > 0 ? "text-red-600" : "text-emerald-600"}>
                      {formatINR(dealer.balance)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No dealer balances outstanding.</p>
            )}
          </Section>
        </div>

        <Section
          title={`Warranty expiring in next ${warrantyDays} days`}
          description="Message customers before warranty ends to bring them back to the shop."
        >
          <div className="mb-4 flex gap-2">
            {[30, 90].map((days) => (
              <Link
                key={days}
                href={`/dashboard/charts?range=${range.preset}&from=${range.from}&to=${range.to}&day=${day}&warranty=${days}`}
                className={buttonVariants({
                  size: "sm",
                  variant: warrantyDays === days ? "default" : "outline",
                })}
              >
                Next {days} days
              </Link>
            ))}
          </div>
          {data.warranties.length ? (
            <div className="grid max-h-[32rem] gap-3 overflow-y-auto pr-1">
              {data.warranties.map((row) => {
                const waPhone = phoneForWhatsApp(row.customerPhone);
                const expiry = getStoreDateString(row.expiry);
                const message = `Hello ${row.customerName}, this is Famous Bag House. The warranty for your ${row.items.join(", ") || "purchase"} (Invoice #${row.id}) expires on ${expiry}. Please visit the shop before expiry if you need any service or checking. Thank you!`;
                return (
                  <div key={row.id} className="flex min-w-0 flex-col gap-2 border-b pb-3 text-sm last:border-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {row.customerName} · Invoice #{row.id}
                      </p>
                      <p className="break-words text-muted-foreground">
                        {row.items.join(", ") || "Item"} · Expires {expiry} · {row.customerPhone || "No phone"}
                      </p>
                    </div>
                    {waPhone && row.customerName.toLowerCase() !== "local" ? (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonVariants({ size: "sm", variant: "outline", className: "shrink-0" })}
                      >
                        WhatsApp reminder
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">No WhatsApp number</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No warranties expiring in this window.</p>
          )}
        </Section>

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2 [&>*]:min-w-0">
          <Section
            title={`Pending deliveries (${data.pendingCount})`}
            description="Oldest first. Open an invoice to verify the delivery OTP."
          >
            {data.pendingDeliveries.length ? (
              <div className="grid max-h-[32rem] gap-3 overflow-y-auto pr-1">
                {data.pendingDeliveries.map((invoice) => {
                  const ageDays = Math.max(
                    0,
                    Math.floor((Date.now() - invoice.createdAt.getTime()) / 86400000),
                  );
                  return (
                    <div key={invoice.id} className="flex min-w-0 flex-col gap-2 border-b pb-3 text-sm last:border-0 sm:flex-row sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium">
                          #{invoice.id} · {invoice.customerName} · {formatINR(invoice.totalAmount)}
                        </p>
                        <p className="break-words text-muted-foreground">
                          {invoice.items.map((item) => `${item.productCategory} × ${item.quantity}`).join(", ")}
                          {" · "}{invoice.customerPhone}
                          {invoice.customerAddress ? ` · ${invoice.customerAddress}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {ageDays === 0 ? "Today" : `${ageDays} day${ageDays === 1 ? "" : "s"} old`} · {getStoreDateString(invoice.createdAt)}
                        </p>
                      </div>
                      <Link
                        href={`/dashboard/view-invoice/${invoice.id}`}
                        className={buttonVariants({ size: "sm", variant: "outline", className: "shrink-0" })}
                      >
                        Open / OTP
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No pending deliveries. All clear.</p>
            )}
          </Section>

          <Section title="Repeat customers" description="Top customers in this range, excluding Local walk-ins.">
            {data.repeatCustomers.length ? (
              <div className="grid gap-3 text-sm">
                {data.repeatCustomers.map((customer) => (
                  <div key={`${customer.name}-${customer.phone}`} className="flex min-w-0 justify-between gap-3 border-b pb-2 last:border-0">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{customer.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {customer.phone} · {customer.visits} visit{customer.visits === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <strong>{formatINR(customer.spend)}</strong>
                      <span className="block text-xs text-muted-foreground">
                        Profit {formatINR(customer.profit)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No named customers in this range.</p>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
