import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStoreDateRange } from "@/lib/store-date";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const { searchParams } = request.nextUrl;
    const fromString = searchParams.get("from");
    const toString = searchParams.get("to");

    if (!fromString || !toString) {
      return NextResponse.json(
        { error: "Missing date params" },
        { status: 400 },
      );
    }

    const { from, toExclusive } = getStoreDateRange(fromString, toString);

    const invoices = await db.invoice.findMany({
      where: {
        createdAt: {
          gte: from,
          lt: toExclusive,
        },
      },
      orderBy: { id: "desc" },
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        totalAmount: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error fetching invoices", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch invoices" },
      { status: 500 },
    );
  }
}
