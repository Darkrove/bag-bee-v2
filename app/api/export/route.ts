import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStoreDateRange, getStoreDateString } from "@/lib/store-date";

export const runtime = "nodejs";
export const maxDuration = 60;

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
}

function csvResponse(filename: string, body: string) {
  return new NextResponse(`\uFEFF${body}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = request.nextUrl.searchParams.get("type") ?? "invoices";
  const today = getStoreDateString();
  const fromString = request.nextUrl.searchParams.get("from") ?? `${today.slice(0, 5)}01-01`;
  const toString = request.nextUrl.searchParams.get("to") ?? today;

  let range: { from: Date; toExclusive: Date };
  try {
    range = getStoreDateRange(fromString, toString);
  } catch {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }

  try {
    if (type === "customers") {
      const customers = await db.customer.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          phone: true,
          address: true,
          createdAt: true,
          _count: { select: { invoices: true } },
        },
      });
      return csvResponse(
        `famous-bag-customers-${today}.csv`,
        toCsv(
          ["Customer ID", "Name", "Phone", "Address", "Invoices", "Created"],
          customers.map((customer) => [
            customer.id,
            customer.name,
            customer.phone,
            customer.address,
            customer._count.invoices,
            getStoreDateString(customer.createdAt),
          ]),
        ),
      );
    }

    if (type === "dealers") {
      const [bills, payments] = await Promise.all([
        db.dealerBill.findMany({
          where: { date: { gte: range.from, lt: range.toExclusive } },
          include: { dealer: { select: { label: true } } },
          orderBy: { date: "asc" },
        }),
        db.dealerPayment.findMany({
          where: { date: { gte: range.from, lt: range.toExclusive } },
          include: { dealer: { select: { label: true } } },
          orderBy: { date: "asc" },
        }),
      ]);
      const rows = [
        ...bills.map((bill) => ({
          date: bill.date,
          row: [
            getStoreDateString(bill.date),
            bill.dealer.label,
            "Bill",
            bill.billNumber ?? "",
            bill.amount,
            "",
            "",
          ],
        })),
        ...payments.map((payment) => ({
          date: payment.date,
          row: [
            getStoreDateString(payment.date),
            payment.dealer.label,
            "Payment",
            "",
            "",
            payment.amount,
            payment.paymentMethod,
          ],
        })),
      ]
        .sort((a, b) => a.date.getTime() - b.date.getTime())
        .map((entry) => entry.row);
      return csvResponse(
        `famous-bag-dealer-ledger-${fromString}-to-${toString}.csv`,
        toCsv(
          ["Date", "Dealer", "Type", "Bill Number", "Bill Amount", "Payment Amount", "Method"],
          rows,
        ),
      );
    }

    if (type !== "invoices") {
      return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
    }

    const invoices = await db.invoice.findMany({
      where: { createdAt: { gte: range.from, lt: range.toExclusive } },
      orderBy: { createdAt: "asc" },
      take: 10000,
      select: {
        id: true,
        createdAt: true,
        customerName: true,
        customerPhone: true,
        customerAddress: true,
        cashierName: true,
        paymentMode: true,
        warrantyPeriod: true,
        deliveryRequired: true,
        deliveredAt: true,
        totalQuantity: true,
        totalAmount: true,
        totalProfit: true,
        items: {
          select: {
            productCategory: true,
            note: true,
            quantity: true,
            price: true,
            amount: true,
            code: true,
            profit: true,
            dealerCode: true,
          },
        },
      },
    });
    return csvResponse(
      `famous-bag-invoices-${fromString}-to-${toString}.csv`,
      toCsv(
        [
          "Invoice",
          "Date",
          "Customer",
          "Phone",
          "Address",
          "Cashier",
          "Payment Mode",
          "Warranty Days",
          "Delivery Required",
          "Delivered Date",
          "Quantity",
          "Total Amount",
          "Total Profit",
          "Items",
        ],
        invoices.map((invoice) => [
          invoice.id,
          getStoreDateString(invoice.createdAt),
          invoice.customerName,
          invoice.customerPhone,
          invoice.customerAddress,
          invoice.cashierName,
          invoice.paymentMode,
          invoice.warrantyPeriod,
          invoice.deliveryRequired ? "Yes" : "No",
          invoice.deliveredAt ? getStoreDateString(invoice.deliveredAt) : "",
          invoice.totalQuantity,
          invoice.totalAmount,
          invoice.totalProfit,
          invoice.items
            .map(
              (item) =>
                `${item.productCategory}${item.note ? ` (${item.note})` : ""} x${item.quantity} @ ${item.price} = ${item.amount} [${item.dealerCode}/${item.code}, profit ${item.profit}]`,
            )
            .join("; "),
        ]),
      ),
    );
  } catch (error) {
    console.error("Export API error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
