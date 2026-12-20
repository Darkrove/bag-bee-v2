"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { InvoiceUpdateRequest } from "@/types/invoice";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const invoiceUpdateSchema = z.object({
  customerName: z.string().trim().min(2).max(30),
  customerPhone: z
    .string()
    .trim()
    .min(10)
    .max(15)
    .refine((phone) => phone.replace(/\D/g, "").length >= 10),
  customerAddress: z.string().trim().min(2),
  cashierName: z.string().trim().min(1),
  paymentMode: z.string().trim().min(1),
  warrantyPeriod: z.string().trim().min(1),
  createdAt: z.string().datetime(),
  items: z
    .array(
      z.object({
        code: z.string().trim().min(1),
        productCategory: z.string().trim().min(1),
        quantity: z.number().int().positive(),
        price: z.number().int().nonnegative(),
        amount: z.number().int().nonnegative(),
        profit: z.number().int(),
        note: z.string().nullable().optional(),
        dealerCode: z.string().trim().min(1),
      }),
    )
    .min(1),
});

export async function updateInvoice(id: number, data: InvoiceUpdateRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { status: "error", message: "Only administrators can edit invoices." };
  }

  if (!Number.isInteger(id) || id < 1) {
    return { status: "error", message: "Invalid invoice." };
  }

  const parsed = invoiceUpdateSchema.safeParse(data);
  if (!parsed.success) {
    return { status: "error", message: "Please check the invoice details." };
  }

  const invoiceData = parsed.data;
  const totalAmount = invoiceData.items.reduce(
    (total, item) => total + item.amount,
    0,
  );
  const totalProfit = invoiceData.items.reduce(
    (total, item) => total + item.profit,
    0,
  );
  const totalQuantity = invoiceData.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const invoiceTimestamp = new Date(invoiceData.createdAt);

  try {
    await db.$transaction(async (transaction) => {
      await transaction.invoice.update({
        where: { id },
        data: {
          customerName: invoiceData.customerName,
          customerPhone: invoiceData.customerPhone,
          customerAddress: invoiceData.customerAddress,
          cashierName: invoiceData.cashierName,
          paymentMode: invoiceData.paymentMode,
          warrantyPeriod: invoiceData.warrantyPeriod,
          createdAt: invoiceTimestamp,
          updatedAt: invoiceTimestamp,
          totalAmount,
          totalProfit,
          totalQuantity,
        },
      });

      await transaction.invoiceItem.deleteMany({ where: { invoiceId: id } });
      await transaction.invoiceItem.createMany({
        data: invoiceData.items.map((item) => ({
          invoiceId: id,
          createdAt: invoiceTimestamp,
          updatedAt: invoiceTimestamp,
          productCategory: item.productCategory,
          note: item.note ?? "",
          quantity: item.quantity,
          price: item.price,
          amount: item.amount,
          code: item.code,
          profit: item.profit,
          dealerCode: item.dealerCode,
        })),
      });
    });

    revalidatePath("/dashboard/invoices");
    revalidatePath(`/dashboard/view-invoice/${id}`);
    revalidatePath(`/dashboard/edit/${id}`);
    return { status: "success" };
  } catch (error) {
    console.error("Error updating invoice:", error);
    return {
      status: "error",
      message: "Failed to update invoice. Please try again.",
    };
  }
}
