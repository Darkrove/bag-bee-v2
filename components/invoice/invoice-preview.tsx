"use client";

import { useEffect, useState } from "react";
import { addDays, format } from "date-fns";
import { Eye, Truck } from "lucide-react";

import { MODES } from "@/components/sales/data";
import { currencyFormatter } from "@/lib/utils";
import { useStore } from "@/store/useStore";

/**
 * Live, paper-style preview of the invoice being created/edited.
 * Mirrors the real invoice (see template/invoice-template.tsx): shop
 * header, bill-to, items table, GST ₹0 summary. Always rendered on a
 * light "paper" surface so it looks like the printed invoice in both
 * light and dark mode.
 */
export function InvoicePreview() {
  const items = useStore((state) => state.items);
  const preview = useStore((state) => state.preview);

  // "Today" is resolved after mount to avoid a server/client date
  // mismatch during hydration.
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    setToday(new Date());
  }, []);

  const invoiceDate = preview.createdAt
    ? new Date(preview.createdAt)
    : today;
  const warrantyDays = Number.parseInt(preview.warranty, 10);
  const warrantyUpTo =
    invoiceDate && Number.isFinite(warrantyDays) && warrantyDays > 0
      ? addDays(invoiceDate, warrantyDays)
      : null;
  const paymentMode = MODES.find((mode) => mode.value === preview.mode)?.label;
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div
      aria-label="Invoice preview"
      className="overflow-hidden rounded-xl border border-neutral-200 bg-white text-neutral-900 shadow-sm"
    >
      <div className="h-2 bg-[#8a79ab]" aria-hidden="true" />
      <div className="space-y-5 p-5 sm:p-8">
        {/* Shop header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/logo.png"
              alt=""
              className="size-9 object-contain"
            />
            <p className="mt-1 text-base font-semibold leading-tight">
              Famous Bag House
            </p>
            <p className="text-xs text-neutral-500">+91 9867081170</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
              Shop No. 5, Ekta Apartment, Nehru Road,
              <br />
              Opp. Ration Office, Dombivli East-421201
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xl font-semibold leading-tight">Invoice</p>
            <p className="mt-1 text-xs font-medium text-neutral-500">
              {preview.invoiceId ? `#${preview.invoiceId}` : "New invoice"}
            </p>
            <p className="text-xs text-neutral-500">
              {invoiceDate ? format(invoiceDate, "dd/MM/yyyy") : "—"}
            </p>
          </div>
        </div>

        {/* Bill to + meta */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-t border-neutral-100 pt-4">
          <div className="min-w-0 max-w-[60%]">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              Bill to
            </p>
            {preview.customerName ? (
              <>
                <p className="break-words text-sm font-semibold">
                  {preview.customerName}
                </p>
                {preview.contact && (
                  <p className="break-all text-xs text-neutral-600">
                    {preview.contact}
                  </p>
                )}
                {preview.address && (
                  <p className="break-words text-xs text-neutral-600">
                    {preview.address}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm italic text-neutral-400">
                Customer details will appear here
              </p>
            )}
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-6">
              <dt className="text-neutral-500">Payment</dt>
              <dd className="font-medium">{paymentMode ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between gap-6">
              <dt className="text-neutral-500">Warranty up to</dt>
              <dd className="font-medium">
                {preview.warranty === "0"
                  ? "No warranty"
                  : warrantyUpTo
                    ? format(warrantyUpTo, "dd/MM/yyyy")
                    : "—"}
              </dd>
            </div>
            {preview.deliveryRequired && (
              <div className="flex items-center justify-end gap-1.5 font-medium text-[#6d5b96]">
                <Truck className="size-3.5" aria-hidden="true" />
                Delivery required
              </div>
            )}
          </dl>
        </div>

        {/* Items */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-200 px-4 py-10 text-center">
            <Eye className="size-6 text-neutral-300" aria-hidden="true" />
            <p className="text-sm font-medium text-neutral-500">
              Add an item to see the preview
            </p>
            <p className="text-xs text-neutral-400">
              Items, totals and customer details update here as you type.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-lg border border-neutral-200">
              <table className="w-full text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                    <th scope="col" className="px-3 py-2 font-medium">
                      Item
                    </th>
                    <th
                      scope="col"
                      className="px-2 py-2 text-right font-medium"
                    >
                      Qty
                    </th>
                    <th
                      scope="col"
                      className="hidden px-2 py-2 text-right font-medium min-[420px]:table-cell"
                    >
                      Rate
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-right font-medium"
                    >
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr
                      key={index}
                      className="border-b border-neutral-100 last:border-0"
                    >
                      <td className="px-3 py-2.5">
                        <span className="break-words font-medium capitalize">
                          {item.productCategory}
                        </span>
                        {item.note && (
                          <span className="uppercase text-neutral-500">
                            {" "}
                            ({item.note})
                          </span>
                        )}
                        <span className="block text-[11px] text-neutral-400">
                          Code {item.code}
                          <span className="min-[420px]:hidden">
                            {" "}
                            · {currencyFormatter.format(item.price)} each
                          </span>
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="hidden px-2 py-2.5 text-right tabular-nums min-[420px]:table-cell">
                        {currencyFormatter.format(item.price)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums">
                        {currencyFormatter.format(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary, mirroring the real invoice */}
            <div className="ml-auto w-full max-w-[240px] space-y-1.5 text-xs sm:text-[13px]">
              <div className="flex justify-between">
                <span className="text-neutral-500">Subtotal</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(total)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">GST (18%)</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-bold">
                <span>Total</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(total)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Amount paid</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(total)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Amount due</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(0)}
                </span>
              </div>
            </div>
          </>
        )}

        <div className="flex items-center justify-between border-t border-neutral-100 pt-4 text-xs text-neutral-500">
          <span className="font-semibold text-neutral-700">Thank you!</span>
          <span>© 2026 Famous Bag</span>
        </div>
      </div>
    </div>
  );
}
