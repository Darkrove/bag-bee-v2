"use server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStoreDateRange } from "@/lib/store-date";
import { Invoice, InvoiceItem } from "@prisma/client";

export interface InvoiceData
  extends Omit<Invoice, "deliveryOtpHash" | "deliveryOtpAttempts"> {
  items: InvoiceItem[];
}

export interface InvoicesResponse {
  status: string;
  data?: InvoiceData[];
  totalSales?: number;
  totalProfit?: number;
}

export async function fetchInvoices(
  fromString: string,
  toString: string,
): Promise<InvoicesResponse> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { status: "error" };
    }

    const { from, toExclusive } = getStoreDateRange(fromString, toString);

    const invoices = await db.invoice.findMany({
      where: {
        createdAt: {
          gte: from,
          lt: toExclusive,
        },
      },
      include: {
        items: true,
      },
    });

    const data: InvoiceData[] = invoices.map((invoice) => {
      const { deliveryOtpHash, deliveryOtpAttempts, ...safeInvoice } = invoice;
      return {
        ...safeInvoice,
      };
    });

    data.sort((a, b) => b.id - a.id); // newest first

    const totalSales = data.reduce((acc, curr) => acc + curr.totalAmount, 0);
    const totalProfit = data.reduce((acc, curr) => acc + curr.totalProfit, 0);

    return { status: "success", data, totalSales, totalProfit };
  } catch (error) {
    // console.log(error)
    return { status: "error" };
  }
}
