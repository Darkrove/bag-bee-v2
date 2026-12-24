import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStoreDateRange, getStoreDateString } from "@/lib/store-date";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  const { searchParams } = request.nextUrl;
  const fromString = searchParams.get("from");
  const toString = searchParams.get("to");

  if (!fromString || !toString) {
    return NextResponse.json({ error: "Missing date params" }, { status: 400 });
  }

  let dateRange: ReturnType<typeof getStoreDateRange>;
  try {
    dateRange = getStoreDateRange(fromString, toString);
  } catch {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }

  const invoices = await db.invoice.findMany({
    where: {
      createdAt: {
        gte: dateRange.from,
        lt: dateRange.toExclusive,
      },
    },
    select: {
      createdAt: true,
      totalAmount: true,
      totalProfit: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const totalsByDate = new Map<
    string,
    { sales: number; profit: number }
  >();
  for (const invoice of invoices) {
    const date = getStoreDateString(invoice.createdAt);
    const totals = totalsByDate.get(date) ?? { sales: 0, profit: 0 };
    totals.sales += invoice.totalAmount;
    totals.profit += invoice.totalProfit;
    totalsByDate.set(date, totals);
  }
  const formatted = Array.from(totalsByDate, ([date, totals]) => ({
    date,
    ...totals,
  }));

  return NextResponse.json({ success: true, data: formatted });
}
