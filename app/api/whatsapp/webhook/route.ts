import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * WhatsApp Cloud API webhook.
 *
 * GET  — Meta verification handshake (WHATSAPP_WEBHOOK_VERIFY_TOKEN).
 * POST — message status updates (sent/delivered/read/failed). Verified with
 *        X-Hub-Signature-256 when WHATSAPP_APP_SECRET is set. Statuses are
 *        logged server-side only; persisting them to the DB is a later phase.
 */

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();

  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

function isValidSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret) return true; // Not configured: accept (documented in setup doc).
  if (!signature?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signature.slice("sha256=".length);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

interface WhatsAppStatus {
  id?: string;
  status?: string;
  recipient_id?: string;
  errors?: Array<{ code?: number; title?: string; message?: string }>;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (!isValidSignature(rawBody, request.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      entry?: Array<{
        changes?: Array<{ value?: { statuses?: WhatsAppStatus[] } }>;
      }>;
    };
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const status of change.value?.statuses ?? []) {
          const errorText = status.errors
            ?.map((e) => `${e.code ?? ""} ${e.title ?? e.message ?? ""}`.trim())
            .join("; ");
          console.info(
            `WhatsApp status: message=${status.id ?? "?"} status=${status.status ?? "?"} recipient=${status.recipient_id ?? "?"}` +
              (errorText ? ` errors=${errorText}` : ""),
          );
        }
      }
    }
  } catch {
    // Malformed payload: still 200 so Meta doesn't retry/disable the webhook.
    console.warn("WhatsApp webhook: could not parse payload.");
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
