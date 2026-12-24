import "server-only";

import type { InvoiceItem } from "@prisma/client";

import type { Props } from "@/components/invoice/invoice-layout";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import {
  DEFAULT_WHATSAPP_API_VERSION,
  DEFAULT_WHATSAPP_TEMPLATE_LANGUAGE,
  DEFAULT_WHATSAPP_TEMPLATE_NAME,
  formatInr,
  maskWhatsAppPhone,
  normalizeWhatsAppPhone,
  sendTemplateWithPdf,
  type WhatsAppConfig,
  type WhatsAppSendResult,
} from "@/lib/whatsapp-cloud";

export type { WhatsAppSendResult };

/**
 * WhatsApp sending is inert until WHATSAPP_ACCESS_TOKEN and
 * WHATSAPP_PHONE_NUMBER_ID are set (see docs/whatsapp-setup.md).
 * Reads process.env directly so the app boots fine without them.
 */
export function getWhatsAppConfig(): WhatsAppConfig | null {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken || !phoneNumberId) return null;
  return {
    accessToken,
    phoneNumberId,
    templateName:
      process.env.WHATSAPP_TEMPLATE_NAME?.trim() ||
      DEFAULT_WHATSAPP_TEMPLATE_NAME,
    templateLanguage:
      process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() ||
      DEFAULT_WHATSAPP_TEMPLATE_LANGUAGE,
    apiVersion:
      process.env.WHATSAPP_API_VERSION?.trim() ||
      DEFAULT_WHATSAPP_API_VERSION,
  };
}

export function isWhatsAppConfigured(): boolean {
  return getWhatsAppConfig() !== null;
}

/**
 * Send an invoice PDF to the customer on WhatsApp.
 * Never throws: returns sent / failed / skipped so invoice creation
 * can never fail or hang because of WhatsApp.
 */
export async function sendInvoiceOnWhatsApp(
  invoice: Props["invoice"],
  invoiceItem: InvoiceItem[],
): Promise<WhatsAppSendResult> {
  try {
    const config = getWhatsAppConfig();
    if (!config) {
      return {
        status: "skipped",
        message:
          "WhatsApp is not configured yet (missing WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID).",
      };
    }

    const to = normalizeWhatsAppPhone(invoice.customerPhone);
    if (!to) {
      return {
        status: "skipped",
        message: `Customer phone "${invoice.customerPhone}" is not a valid WhatsApp number.`,
      };
    }
    const phoneMasked = maskWhatsAppPhone(to);

    const pdf = await renderInvoicePdf(invoice, invoiceItem);
    const { messageId } = await sendTemplateWithPdf({
      config,
      to,
      pdf,
      filename: `invoice-${invoice.id}.pdf`,
      params: {
        customerName: invoice.customerName,
        invoiceNumber: `#${invoice.id}`,
        totalFormatted: formatInr(invoice.totalAmount),
      },
    });

    return {
      status: "sent",
      message: `Invoice sent on WhatsApp to ${phoneMasked}.`,
      messageId,
      phoneMasked,
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Unknown WhatsApp error.";
    console.error(
      `WhatsApp invoice send failed for invoice #${invoice.id}: ${reason}`,
    );
    return {
      status: "failed",
      message: `WhatsApp send failed: ${reason}`,
    };
  }
}
