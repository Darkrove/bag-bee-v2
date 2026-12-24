"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  sendInvoiceOnWhatsApp,
  type WhatsAppSendResult,
} from "@/lib/whatsapp-api";

/**
 * (Re)send an existing invoice to the customer on WhatsApp.
 * Any signed-in user who can view/create invoices may send, matching
 * getInvoiceById / createInvoice permissions.
 */
export async function sendInvoiceWhatsApp(
  invoiceId: number,
): Promise<WhatsAppSendResult> {
  const session = await auth();
  if (!session?.user) {
    return {
      status: "failed",
      message: "You must be signed in to send invoices on WhatsApp.",
    };
  }

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });
  if (!invoice) {
    return { status: "failed", message: "Invoice not found." };
  }

  const { items, ...invoiceFields } = invoice;
  return sendInvoiceOnWhatsApp(invoiceFields, items);
}
