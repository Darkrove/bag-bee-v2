import "server-only";

import { db } from "@/lib/db";
import {
  addDaysToStoreDate,
  getStoreDateRange,
  getStoreDateString,
} from "@/lib/store-date";

export type AnalyticsRange = {
  preset: "today" | "week" | "month" | "year" | "custom";
  from: string;
  to: string;
  fromDate: Date;
  toExclusive: Date;
  prevFromDate: Date;
  prevToExclusive: Date;
  days: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function resolveAnalyticsRange(params: {
  range?: string;
  from?: string;
  to?: string;
}): AnalyticsRange {
  const today = getStoreDateString();
  const preset = (["today", "week", "month", "year", "custom"].includes(
    params.range ?? "",
  )
    ? params.range
    : params.from && params.to
      ? "custom"
      : "month") as AnalyticsRange["preset"];

  let from = today;
  let to = today;
  if (preset === "week") from = addDaysToStoreDate(today, -6);
  if (preset === "month") from = `${today.slice(0, 8)}01`;
  if (preset === "year") from = `${today.slice(0, 5)}01-01`;
  if (preset === "custom" && params.from && params.to) {
    from = params.from;
    to = params.to;
  }

  let range: { from: Date; toExclusive: Date };
  try {
    range = getStoreDateRange(from, to);
  } catch {
    from = `${today.slice(0, 8)}01`;
    to = today;
    range = getStoreDateRange(from, to);
  }
  const days = Math.max(
    1,
    Math.round((range.toExclusive.getTime() - range.from.getTime()) / DAY_MS),
  );
  return {
    preset,
    from,
    to,
    fromDate: range.from,
    toExclusive: range.toExclusive,
    prevFromDate: new Date(range.from.getTime() - days * DAY_MS),
    prevToExclusive: range.from,
    days,
  };
}

export function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

async function kpiFor(from: Date, toExclusive: Date) {
  const agg = await db.invoice.aggregate({
    where: { createdAt: { gte: from, lt: toExclusive } },
    _count: { _all: true },
    _sum: { totalAmount: true, totalProfit: true, totalQuantity: true },
    _avg: { totalAmount: true, totalQuantity: true },
  });
  return {
    sales: agg._sum.totalAmount ?? 0,
    profit: agg._sum.totalProfit ?? 0,
    transactions: agg._count._all,
    quantity: agg._sum.totalQuantity ?? 0,
    avgTicket: agg._avg.totalAmount ?? 0,
    avgQuantity: agg._avg.totalQuantity ?? 0,
  };
}

type TrendRow = { bucket: Date; sales: bigint | number; profit: bigint | number; bills: bigint | number };
type HeatRow = { dow: number; hour: number; bills: bigint | number };
type WarrantyRow = {
  id: number;
  customerName: string;
  customerPhone: string;
  warrantyPeriod: string;
  createdAt: Date;
  expiry: Date;
};

export async function getAnalytics(range: AnalyticsRange, warrantyDays: 30 | 90) {
  const where = { createdAt: { gte: range.fromDate, lt: range.toExclusive } };
  const bucket = range.days <= 62 ? "day" : range.days <= 400 ? "week" : "month";

  const [
    current,
    previous,
    trendRows,
    categories,
    dealers,
    payments,
    heatRows,
    itemCount,
    flaggedItems,
    flaggedExamples,
    repeatCustomers,
    pendingDeliveries,
    pendingCount,
    warrantyRows,
    dealerList,
    billSums,
    paymentSums,
    oldestBills,
  ] = await Promise.all([
    kpiFor(range.fromDate, range.toExclusive),
    kpiFor(range.prevFromDate, range.prevToExclusive),
    db.$queryRaw<TrendRow[]>`
      SELECT date_trunc(${bucket}::text, "createdAt" AT TIME ZONE 'Asia/Kolkata') AS bucket,
             COALESCE(SUM("totalAmount"), 0) AS sales,
             COALESCE(SUM("totalProfit"), 0) AS profit,
             COUNT(*) AS bills
      FROM "Invoice"
      WHERE "createdAt" >= ${range.fromDate} AND "createdAt" < ${range.toExclusive}
      GROUP BY bucket ORDER BY bucket ASC`,
    db.invoiceItem.groupBy({
      by: ["productCategory"],
      where: { invoice: where },
      _sum: { amount: true, profit: true, quantity: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: "desc" } },
      take: 15,
    }),
    db.invoiceItem.groupBy({
      by: ["dealerCode"],
      where: { invoice: where },
      _sum: { amount: true, profit: true, quantity: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: "desc" } },
      take: 15,
    }),
    db.invoice.groupBy({
      by: ["paymentMode"],
      where,
      _sum: { totalAmount: true, totalProfit: true },
      _count: { _all: true },
      _avg: { totalAmount: true },
      orderBy: { _sum: { totalAmount: "desc" } },
    }),
    db.$queryRaw<HeatRow[]>`
      SELECT EXTRACT(DOW FROM "createdAt" AT TIME ZONE 'Asia/Kolkata')::int AS dow,
             EXTRACT(HOUR FROM "createdAt" AT TIME ZONE 'Asia/Kolkata')::int AS hour,
             COUNT(*) AS bills
      FROM "Invoice"
      WHERE "createdAt" >= ${range.fromDate} AND "createdAt" < ${range.toExclusive}
      GROUP BY dow, hour`,
    db.invoiceItem.count({ where: { invoice: where } }),
    db.invoiceItem.count({ where: { invoice: where, profit: { lte: 0 } } }),
    db.invoiceItem.findMany({
      where: { invoice: where, profit: { lte: 0 } },
      select: {
        invoiceId: true,
        productCategory: true,
        code: true,
        dealerCode: true,
        price: true,
        profit: true,
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.invoice.groupBy({
      by: ["customerName", "customerPhone"],
      where: {
        ...where,
        customerName: { not: "Local", mode: "insensitive" },
      },
      _sum: { totalAmount: true, totalProfit: true },
      _count: { _all: true },
      orderBy: { _sum: { totalAmount: "desc" } },
      take: 10,
    }),
    db.invoice.findMany({
      where: { deliveryRequired: true, deliveredAt: null },
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        customerAddress: true,
        totalAmount: true,
        createdAt: true,
        items: { select: { productCategory: true, quantity: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
    db.invoice.count({ where: { deliveryRequired: true, deliveredAt: null } }),
    db.$queryRaw<WarrantyRow[]>`
      SELECT id, "customerName", "customerPhone", "warrantyPeriod", "createdAt",
             ("createdAt" + ("warrantyPeriod"::int * INTERVAL '1 day')) AS expiry
      FROM "Invoice"
      WHERE "warrantyPeriod" ~ '^[0-9]+$'
        AND "warrantyPeriod"::int > 0
        AND ("createdAt" + ("warrantyPeriod"::int * INTERVAL '1 day')) >= NOW()
        AND ("createdAt" + ("warrantyPeriod"::int * INTERVAL '1 day')) < NOW() + (${warrantyDays} * INTERVAL '1 day')
      ORDER BY expiry ASC
      LIMIT 100`,
    db.dealer.findMany({
      select: { id: true, label: true, value: true, contactNumber: true },
      orderBy: { label: "asc" },
    }),
    db.dealerBill.groupBy({
      by: ["dealerId"],
      _sum: { amount: true },
      _count: { _all: true },
    }),
    db.dealerPayment.groupBy({
      by: ["dealerId"],
      _sum: { amount: true },
      _count: { _all: true },
    }),
    db.dealerBill.groupBy({
      by: ["dealerId"],
      _min: { date: true },
    }),
  ]);

  // Fill trend gaps so the chart shows quiet days too.
  const trendMap = new Map(
    trendRows.map((row) => [
      getStoreDateString(new Date(row.bucket)),
      {
        sales: Number(row.sales),
        profit: Number(row.profit),
        bills: Number(row.bills),
      },
    ]),
  );
  const trend: { label: string; sales: number; profit: number; bills: number }[] = [];
  const bucketStarts: string[] = [];
  if (bucket === "day") {
    for (let offset = 0; offset < range.days; offset += 1)
      bucketStarts.push(addDaysToStoreDate(range.from, offset));
  } else if (bucket === "week") {
    const fromDate = new Date(`${range.from}T12:00:00Z`);
    const mondayOffset = (fromDate.getUTCDay() + 6) % 7;
    let cursor = addDaysToStoreDate(range.from, -mondayOffset);
    while (cursor <= range.to) {
      bucketStarts.push(cursor);
      cursor = addDaysToStoreDate(cursor, 7);
    }
  } else {
    let cursor = `${range.from.slice(0, 8)}01`;
    while (cursor <= range.to) {
      bucketStarts.push(cursor);
      const [y, m] = cursor.split("-").map(Number);
      cursor = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    }
  }
  for (const key of bucketStarts) {
    const values = trendMap.get(key) ?? { sales: 0, profit: 0, bills: 0 };
    trend.push({
      label:
        bucket === "month"
          ? new Date(`${key}T12:00:00`).toLocaleDateString("en-IN", {
              month: "short",
              year: "2-digit",
            })
          : new Date(`${key}T12:00:00`).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            }),
      ...values,
    });
  }

  const totalCategorySales = categories.reduce(
    (sum, row) => sum + (row._sum.amount ?? 0),
    0,
  );
  const totalDealerSales = dealers.reduce(
    (sum, row) => sum + (row._sum.amount ?? 0),
    0,
  );
  const leaderboard = (
    rows: typeof categories,
    name: (row: (typeof categories)[number]) => string,
    total: number,
  ) =>
    rows.map((row) => {
      const sales = row._sum.amount ?? 0;
      const profit = row._sum.profit ?? 0;
      return {
        name: name(row),
        sales,
        profit,
        margin: sales === 0 ? 0 : (profit / sales) * 100,
        share: total === 0 ? 0 : (sales / total) * 100,
        units: row._sum.quantity ?? 0,
        lines: row._count._all,
      };
    });

  const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  let heatMax = 0;
  for (const row of heatRows) {
    heatmap[row.dow][row.hour] = Number(row.bills);
    heatMax = Math.max(heatMax, Number(row.bills));
  }

  const warrantyItems = warrantyRows.length
    ? await db.invoiceItem.findMany({
        where: { invoiceId: { in: warrantyRows.map((row) => row.id) } },
        select: { invoiceId: true, productCategory: true, note: true, quantity: true },
      })
    : [];
  const itemsByInvoice = new Map<number, string[]>();
  for (const item of warrantyItems) {
    const label = `${item.productCategory}${item.note ? ` (${item.note})` : ""} × ${item.quantity}`;
    itemsByInvoice.set(item.invoiceId, [
      ...(itemsByInvoice.get(item.invoiceId) ?? []),
      label,
    ]);
  }

  const billByDealer = new Map(billSums.map((row) => [row.dealerId, row]));
  const paymentByDealer = new Map(paymentSums.map((row) => [row.dealerId, row]));
  const oldestByDealer = new Map(
    oldestBills.map((row) => [row.dealerId, row._min.date]),
  );
  const dealerDues = dealerList
    .map((dealer) => {
      const billed = billByDealer.get(dealer.id)?._sum.amount ?? 0;
      const paid = paymentByDealer.get(dealer.id)?._sum.amount ?? 0;
      return {
        id: dealer.id,
        name: dealer.label,
        contactNumber: dealer.contactNumber,
        billed,
        paid,
        balance: billed - paid,
        oldestBill: oldestByDealer.get(dealer.id) ?? null,
      };
    })
    .filter((dealer) => dealer.balance !== 0)
    .sort((a, b) => b.balance - a.balance);

  return {
    kpis: {
      current,
      previous,
      change: {
        sales: pctChange(current.sales, previous.sales),
        profit: pctChange(current.profit, previous.profit),
        transactions: pctChange(current.transactions, previous.transactions),
        avgTicket: pctChange(current.avgTicket, previous.avgTicket),
      },
    },
    trend,
    bucket,
    categories: leaderboard(categories, (row) => row.productCategory, totalCategorySales),
    dealers: leaderboard(
      dealers as unknown as typeof categories,
      (row) => (row as unknown as (typeof dealers)[number]).dealerCode,
      totalDealerSales,
    ),
    payments: payments.map((row) => ({
      mode: row.paymentMode,
      sales: row._sum.totalAmount ?? 0,
      profit: row._sum.totalProfit ?? 0,
      bills: row._count._all,
      avgTicket: row._avg.totalAmount ?? 0,
    })),
    heatmap,
    heatMax,
    basket: {
      itemsPerBill:
        current.transactions === 0 ? 0 : itemCount / current.transactions,
      quantityPerBill: current.avgQuantity,
      itemLines: itemCount,
    },
    flaggedItems,
    flaggedExamples,
    repeatCustomers: repeatCustomers.map((row) => ({
      name: row.customerName,
      phone: row.customerPhone,
      spend: row._sum.totalAmount ?? 0,
      profit: row._sum.totalProfit ?? 0,
      visits: row._count._all,
    })),
    pendingDeliveries,
    pendingCount,
    warranties: warrantyRows.map((row) => ({
      ...row,
      items: itemsByInvoice.get(row.id) ?? [],
    })),
    dealerDues,
    totalDealerPayable: dealerDues.reduce(
      (sum, dealer) => sum + Math.max(0, dealer.balance),
      0,
    ),
  };
}

export async function getDayEndReport(day: string) {
  const { from, toExclusive } = getStoreDateRange(day, day);
  const where = { createdAt: { gte: from, lt: toExclusive } };
  const [totals, payments, pendingCount] = await Promise.all([
    kpiFor(from, toExclusive),
    db.invoice.groupBy({
      by: ["paymentMode"],
      where,
      _sum: { totalAmount: true },
      _count: { _all: true },
      orderBy: { _sum: { totalAmount: "desc" } },
    }),
    db.invoice.count({ where: { deliveryRequired: true, deliveredAt: null } }),
  ]);
  const byMode = new Map(
    payments.map((row) => [
      row.paymentMode.toLowerCase(),
      { sales: row._sum.totalAmount ?? 0, bills: row._count._all },
    ]),
  );
  const modes = ["cash", "online", "card", "cheque"].map((mode) => ({
    mode,
    sales: byMode.get(mode)?.sales ?? 0,
    bills: byMode.get(mode)?.bills ?? 0,
  }));
  const otherModes = payments
    .filter((row) => !modes.some((mode) => mode.mode === row.paymentMode.toLowerCase()))
    .map((row) => ({
      mode: row.paymentMode,
      sales: row._sum.totalAmount ?? 0,
      bills: row._count._all,
    }));
  return { day, totals, modes: [...modes, ...otherModes], pendingCount };
}
