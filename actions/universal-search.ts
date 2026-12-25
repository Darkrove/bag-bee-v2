"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  isSearchableQuery,
  parseAmount,
  parseInvoiceId,
  phoneVariants,
} from "@/lib/universal-search-query";

export interface UniversalSearchInvoice {
  id: number;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  paymentMode: string;
  createdAt: string;
  matchedItem?: string;
}

export interface UniversalSearchCustomer {
  id: string;
  name: string;
  phone: string;
  address: string;
}

export interface UniversalSearchDealer {
  id: string;
  label: string;
  contactNumber: string | null;
}

export interface UniversalSearchProduct {
  id: string;
  label: string;
}

export interface UniversalSearchResults {
  invoices: UniversalSearchInvoice[];
  customers: UniversalSearchCustomer[];
  dealers: UniversalSearchDealer[];
  products: UniversalSearchProduct[];
}

const EMPTY: UniversalSearchResults = {
  invoices: [],
  customers: [],
  dealers: [],
  products: [],
};

const contains = (value: string) => ({
  contains: value,
  mode: "insensitive" as const,
});

/**
 * Universal search across invoices, customers, dealers and products.
 * Signed-in users only (same data they already see in the app).
 * Customers/Dealers/Products pages are open to USER and ADMIN alike
 * (see config/dashboard.ts), so all groups are safe for both roles.
 */
export async function universalSearch(
  rawQuery: string,
): Promise<UniversalSearchResults> {
  const session = await auth();
  if (!session?.user) return EMPTY;

  const query = rawQuery.trim().slice(0, 80);
  if (!isSearchableQuery(query)) return EMPTY;

  const invoiceId = parseInvoiceId(query);
  const amount = parseAmount(query);
  const phones = phoneVariants(query);

  const invoiceOr: Record<string, unknown>[] = [
    { customerName: contains(query) },
    { customerAddress: contains(query) },
    { paymentMode: contains(query) },
    {
      items: {
        some: {
          OR: [
            { productCategory: contains(query) },
            { dealerCode: contains(query) },
            { code: contains(query) },
            { note: contains(query) },
          ],
        },
      },
    },
  ];
  if (invoiceId !== null) invoiceOr.push({ id: invoiceId });
  if (amount !== null) invoiceOr.push({ totalAmount: amount });
  for (const phone of phones) {
    invoiceOr.push({ customerPhone: { contains: phone } });
  }

  const customerOr: Record<string, unknown>[] = [
    { name: contains(query) },
    { address: contains(query) },
  ];
  for (const phone of phones) {
    customerOr.push({ phone: { contains: phone } });
  }

  const dealerOr: Record<string, unknown>[] = [
    { label: contains(query) },
    { value: contains(query) },
  ];
  for (const phone of phones) {
    dealerOr.push({ contactNumber: { contains: phone } });
  }

  try {
    const [invoices, customers, dealers, products] = await Promise.all([
      db.invoice.findMany({
        where: { OR: invoiceOr },
        orderBy: { id: "desc" },
        take: 8,
        select: {
          id: true,
          customerName: true,
          customerPhone: true,
          totalAmount: true,
          paymentMode: true,
          createdAt: true,
          items: {
            select: {
              productCategory: true,
              dealerCode: true,
              code: true,
              note: true,
            },
            take: 5,
          },
        },
      }),
      db.customer.findMany({
        where: { OR: customerOr },
        orderBy: { name: "asc" },
        take: 5,
        select: { id: true, name: true, phone: true, address: true },
      }),
      db.dealer.findMany({
        where: { OR: dealerOr },
        orderBy: { label: "asc" },
        take: 5,
        select: { id: true, label: true, contactNumber: true },
      }),
      db.product.findMany({
        where: {
          OR: [{ label: contains(query) }, { value: contains(query) }],
        },
        orderBy: { label: "asc" },
        take: 5,
        select: { id: true, label: true },
      }),
    ]);

    const lowerQuery = query.toLowerCase();
    const mappedInvoices = invoices.map((invoice) => {
      const matched = invoice.items.find((item) =>
        [item.productCategory, item.dealerCode, item.code, item.note ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(lowerQuery),
      );
      return {
        id: invoice.id,
        customerName: invoice.customerName,
        customerPhone: invoice.customerPhone,
        totalAmount: invoice.totalAmount,
        paymentMode: invoice.paymentMode,
        createdAt: invoice.createdAt.toISOString(),
        matchedItem: matched
          ? `${matched.productCategory}${matched.note ? ` (${matched.note})` : ""} · ${matched.dealerCode} · Code ${matched.code}`
          : undefined,
      };
    });

    // Exact invoice-id match first, then newest.
    mappedInvoices.sort((a, b) => {
      if (invoiceId !== null) {
        if (a.id === invoiceId) return -1;
        if (b.id === invoiceId) return 1;
      }
      return b.id - a.id;
    });

    return {
      invoices: mappedInvoices,
      customers,
      dealers,
      products,
    };
  } catch {
    return EMPTY;
  }
}
