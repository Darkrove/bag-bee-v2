/**
 * Pure helpers + Graph API calls for WhatsApp Cloud API invoice sending.
 *
 * This module never reads process.env and never logs credentials, so it can
 * be unit-tested with a mocked fetch. Server-only wiring (env config, PDF
 * generation) lives in lib/whatsapp-api.ts — do not import that from client
 * components.
 */

export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  templateName: string;
  templateLanguage: string;
  apiVersion: string;
}

export type WhatsAppSendStatus = "sent" | "failed" | "skipped";

export interface WhatsAppSendResult {
  status: WhatsAppSendStatus;
  /** Human-readable summary safe to show in the UI. Never contains secrets. */
  message: string;
  messageId?: string;
  /** Masked recipient, e.g. +91 ••••••3210 */
  phoneMasked?: string;
}

export const DEFAULT_WHATSAPP_TEMPLATE_NAME = "invoice_receipt";
export const DEFAULT_WHATSAPP_TEMPLATE_LANGUAGE = "en";
// Graph API v25.0 (Feb 2026, supported until Jul 2028). Override with
// WHATSAPP_API_VERSION when upgrading.
export const DEFAULT_WHATSAPP_API_VERSION = "v25.0";

const PLACEHOLDER_NUMBERS = new Set([
  "1234567890",
  "9876543210",
  "0123456789",
  "9999999999",
  "8888888888",
  "7777777777",
  "6666666666",
  "0000000000",
]);

/**
 * Normalise a phone number to WhatsApp format (country code + number,
 * digits only). Returns null for clearly invalid / placeholder numbers.
 *
 * - 10-digit Indian mobile (starts 6-9) -> 91 prefix
 * - 0 + 10-digit Indian mobile -> 91 prefix
 * - 91 + 10-digit Indian mobile -> unchanged
 * - other 11-15 digit numbers -> treated as international, unchanged
 */
export function normalizeWhatsAppPhone(
  phone: string | null | undefined,
): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (!digits) return null;

  const isIndianMobile = (ten: string) => /^[6-9]\d{9}$/.test(ten);

  let normalized: string | null = null;
  if (digits.length === 10 && isIndianMobile(digits)) {
    normalized = `91${digits}`;
  } else if (
    digits.length === 11 &&
    digits.startsWith("0") &&
    isIndianMobile(digits.slice(1))
  ) {
    normalized = `91${digits.slice(1)}`;
  } else if (
    digits.length === 12 &&
    digits.startsWith("91") &&
    isIndianMobile(digits.slice(2))
  ) {
    normalized = digits;
  } else if (digits.length >= 11 && digits.length <= 15 && !digits.startsWith("91")) {
    // Non-Indian international number.
    normalized = digits;
  }

  if (!normalized) return null;

  const national = normalized.startsWith("91")
    ? normalized.slice(2)
    : normalized;
  if (
    PLACEHOLDER_NUMBERS.has(national) ||
    /^(\d)\1+$/.test(national) ||
    national === "1234567890"
  ) {
    return null;
  }
  return normalized;
}

export function maskWhatsAppPhone(normalized: string): string {
  if (normalized.length <= 4) return "••••";
  const country = normalized.startsWith("91") ? "+91 " : "+";
  const rest = normalized.startsWith("91") ? normalized.slice(2) : normalized;
  return `${country}••••••${rest.slice(-4)}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
}

export interface InvoiceTemplateParams {
  customerName: string;
  invoiceNumber: string;
  totalFormatted: string;
}

/** Build the template message payload (document header + 3 body params). */
export function buildTemplatePayload(args: {
  to: string;
  templateName: string;
  templateLanguage: string;
  mediaId: string;
  filename: string;
  params: InvoiceTemplateParams;
}) {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: args.to,
    type: "template",
    template: {
      name: args.templateName,
      language: { code: args.templateLanguage },
      components: [
        {
          type: "header",
          parameters: [
            {
              type: "document",
              document: { id: args.mediaId, filename: args.filename },
            },
          ],
        },
        {
          type: "body",
          parameters: [
            { type: "text", text: args.params.customerName },
            { type: "text", text: args.params.invoiceNumber },
            { type: "text", text: args.params.totalFormatted },
          ],
        },
      ],
    },
  };
}

/** Extract a readable message from a Graph API error body. */
export function parseGraphError(body: unknown, httpStatus: number): string {
  const err = (body as { error?: Record<string, unknown> } | null)?.error;
  if (err && typeof err === "object") {
    const message =
      typeof err.message === "string" ? err.message : undefined;
    const code = typeof err.code === "number" ? err.code : undefined;
    const details =
      typeof err.error_data === "object" &&
      err.error_data !== null &&
      typeof (err.error_data as Record<string, unknown>).details === "string"
        ? ((err.error_data as Record<string, unknown>).details as string)
        : undefined;
    const parts = [message, details].filter(Boolean);
    if (parts.length > 0) {
      return code ? `${parts.join(" — ")} (code ${code})` : parts.join(" — ");
    }
  }
  return `WhatsApp API request failed (HTTP ${httpStatus}).`;
}

type FetchImpl = typeof fetch;

async function fetchWithTimeout(
  fetchImpl: FetchImpl,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Upload the invoice PDF to Meta, then send the template message.
 * Throws an Error with a readable message on any failure; callers catch.
 */
export async function sendTemplateWithPdf(args: {
  config: WhatsAppConfig;
  to: string;
  pdf: Buffer | Uint8Array;
  filename: string;
  params: InvoiceTemplateParams;
  fetchImpl?: FetchImpl;
  timeoutMs?: number;
}): Promise<{ messageId?: string }> {
  const fetchImpl = args.fetchImpl ?? fetch;
  const timeoutMs = args.timeoutMs ?? 15_000;
  const base = `https://graph.facebook.com/${args.config.apiVersion}/${args.config.phoneNumberId}`;
  const authHeader = { Authorization: `Bearer ${args.config.accessToken}` };

  // 1. Upload media.
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", "application/pdf");
  form.append(
    "file",
    new Blob([new Uint8Array(args.pdf)], { type: "application/pdf" }),
    args.filename,
  );

  let mediaResponse: Response;
  try {
    mediaResponse = await fetchWithTimeout(
      fetchImpl,
      `${base}/media`,
      { method: "POST", headers: authHeader, body: form },
      timeoutMs,
    );
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === "AbortError"
        ? "WhatsApp media upload timed out."
        : "Could not reach WhatsApp to upload the invoice PDF.",
    );
  }
  const mediaBody = await readJson(mediaResponse);
  if (!mediaResponse.ok) {
    throw new Error(parseGraphError(mediaBody, mediaResponse.status));
  }
  const mediaId = (mediaBody as { id?: string } | null)?.id;
  if (!mediaId) {
    throw new Error("WhatsApp did not return a media id for the invoice PDF.");
  }

  // 2. Send template message with document header.
  const payload = buildTemplatePayload({
    to: args.to,
    templateName: args.config.templateName,
    templateLanguage: args.config.templateLanguage,
    mediaId,
    filename: args.filename,
    params: args.params,
  });

  let sendResponse: Response;
  try {
    sendResponse = await fetchWithTimeout(
      fetchImpl,
      `${base}/messages`,
      {
        method: "POST",
        headers: { ...authHeader, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      timeoutMs,
    );
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === "AbortError"
        ? "WhatsApp message send timed out."
        : "Could not reach WhatsApp to send the invoice.",
    );
  }
  const sendBody = await readJson(sendResponse);
  if (!sendResponse.ok) {
    throw new Error(parseGraphError(sendBody, sendResponse.status));
  }
  const messageId = (
    sendBody as { messages?: Array<{ id?: string }> } | null
  )?.messages?.[0]?.id;
  return { messageId };
}
