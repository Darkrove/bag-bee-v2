import "server-only";

import { readFile } from "fs/promises";
import path from "path";
import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import type { InvoiceItem } from "@prisma/client";

import InvoiceTemplate from "@/template/invoice-template";
import type { Props } from "@/components/invoice/invoice-layout";

let cachedLogoDataUri: string | null | undefined;

async function getLogoDataUri(): Promise<string | undefined> {
  if (cachedLogoDataUri !== undefined) return cachedLogoDataUri ?? undefined;
  try {
    const logo = await readFile(
      path.join(process.cwd(), "public", "assets", "logo.png"),
    );
    cachedLogoDataUri = `data:image/png;base64,${logo.toString("base64")}`;
  } catch {
    // PDF still renders without the logo; don't fail invoice sending for it.
    cachedLogoDataUri = null;
  }
  return cachedLogoDataUri ?? undefined;
}

/**
 * Render the same invoice PDF the Download button produces, on the server.
 * Requires the Node.js runtime (not Edge).
 */
export async function renderInvoicePdf(
  invoice: Props["invoice"],
  invoiceItem: InvoiceItem[],
): Promise<Buffer> {
  const logoSrc = await getLogoDataUri();
  return renderToBuffer(
    <InvoiceTemplate
      invoice={invoice}
      invoiceItem={invoiceItem}
      totalSales={invoice.totalAmount}
      me={{
        name: "",
        address: undefined,
        city: "",
        mail: "",
        contact: "",
      }}
      logoSrc={logoSrc}
    />,
  );
}
