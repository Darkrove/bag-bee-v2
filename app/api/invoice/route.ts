export const runtime = "nodejs";
export const maxDuration = 60

import { NextRequest, NextResponse } from "next/server";
import messages from "@/constants/messages";
import { z } from "zod";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStoreDateRange } from "@/lib/store-date";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;

  const fromString = searchParams.get("from") || "";
  const toString = searchParams.get("to") || "";

  try {
    const start = Date.now();

    if (!fromString || !toString) {
      return NextResponse.json(
        { error: "Missing required parameter(s)" },
        { status: 400 },
      );
    }

    const { from, toExclusive } = getStoreDateRange(fromString, toString);

    if (isNaN(from.getTime()) || isNaN(toExclusive.getTime())) {
      return NextResponse.json(
        { error: "Invalid date format" },
        { status: 400 },
      );
    }

    const summary = await db.invoice.aggregate({
      where: {
        createdAt: {
          gte: from,
          lt: toExclusive,
        },
      },
      _count: { _all: true },
      _sum: {
        totalAmount: true,
        totalProfit: true,
      },
    });
    

    const end = Date.now();

    return NextResponse.json({
      success: true,
      message: "GET /api/invoice",
      time: `${end - start}ms`,
      data: {
        count: summary._count._all || 0,
        totalSales: summary._sum.totalAmount || 0,
        totalProfit: summary._sum.totalProfit || 0,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Invoice API error:", error)
    return NextResponse.json(
      { error: "Internal Server Error" ,
      details: String(error) },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  // Editing an invoice is admin-only, matching the updateInvoice action.
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const {
      id,
      customerName,
      customerPhone,
      customerAddress,
      paymentMode,
      warrantyPeriod,
      cashierName,
      totalAmount,
      totalProfit,
      totalQuantity,
      items,
    } = await request.json();

    if (!id) {
      return NextResponse.json(messages.request.invalid, { status: 400 });
    }

    const start = Date.now();

    // Update the invoice
    await db.$transaction([
      db.invoice.update({
        where: { id },
        data: {
          customerName,
          customerPhone,
          customerAddress,
          paymentMode,
          warrantyPeriod,
          cashierName,
          totalAmount,
          totalProfit,
          totalQuantity,
          updatedAt: new Date(),
        },
      }),
      ...items.map((item: any) =>
        db.invoiceItem.update({
          where: { id: item.id },
          data: {
            productCategory: item.productCategory,
            quantity: item.quantity,
            price: item.price,
            amount: item.amount,
            note: item.note,
            code: item.code,
            profit: item.profit,
            dealerCode: item.dealerCode,
            updatedAt: new Date(),
          },
        }),
      ),
    ]);

    const end = Date.now();

    return NextResponse.json(
      {
        success: true,
        message: messages.updated,
        id,
        time: `${end - start}ms`,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.log(error);

      return NextResponse.json({ error: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error, message: messages.request.failed },
      { status: 500 },
    );
  }
}
