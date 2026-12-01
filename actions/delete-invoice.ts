"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function deleteInvoice(invoiceId: number) {
  const session = await auth();
  if (!session?.user || session.user.role !== UserRole.ADMIN) {
    return { error: "Unauthorized" };
  }

  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    return { error: "Invalid invoice ID" };
  }

  try {
    await db.$transaction(async (transaction) => {
      await transaction.invoiceItem.deleteMany({
        where: { invoiceId },
      });
      await transaction.invoice.delete({
        where: { id: invoiceId },
      });
    });

    revalidatePath("/dashboard/invoices");
    revalidatePath(`/dashboard/view-invoice/${invoiceId}`);
    return { error: null };
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return { error: "Failed to delete invoice" };
  }
}
