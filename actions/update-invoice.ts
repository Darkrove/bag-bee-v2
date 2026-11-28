"use server";
import { db } from "@/lib/db";
import { Invoice, InvoiceItem } from "@prisma/client";

export interface Status {
  status: string;
}

export const updateInvoice = async (
  id: number,
  data: Partial<
    Pick<
      Invoice,
      | "customerName"
      | "customerPhone"
      | "customerAddress"
      | "cashierName"
      | "totalAmount"
      | "totalProfit"
      | "totalQuantity"
      | "paymentMode"
      | "warrantyPeriod"
    >
  >,
): Promise<Status> => {
  try {
    const {
      customerName,
      customerPhone,
      customerAddress,
      cashierName,
      totalAmount,
      totalProfit,
      totalQuantity,
      paymentMode,
      warrantyPeriod,
    } = data
    const invoice = await db.invoice.update({
      where: { id },
      data: {
        customerName,
        customerPhone,
        customerAddress,
        cashierName,
        totalAmount,
        totalProfit,
        totalQuantity,
        paymentMode,
        warrantyPeriod,
      },
    });
    return { status: "success" };
  } catch (error) {
    return { status: "error" };
  }
};
