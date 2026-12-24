"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, Loader2, Plus } from "lucide-react";

import { InvoicePreview } from "@/components/invoice/invoice-preview";
import { Button } from "@/components/ui/button";
import { cn, currencyFormatter } from "@/lib/utils";
import { useStore } from "@/store/useStore";

/**
 * Form | Preview toggle for Create/Edit Invoice, same on desktop and
 * mobile (Metro's request: the old desktop side-column preview was too
 * short/narrow, so preview is now a full-width view like mobile).
 *
 * - Form view: the previous layout exactly as designed before PR #8/#9
 *   (Choose Product card + New/Edit Invoice card), passed as children.
 * - Preview view: form hidden, paper-style invoice preview centred at
 *   a comfortable A4-like width, with Back to Form + Create/Save below.
 *
 * Both views stay mounted (CSS hide only), so switching never loses
 * typed data. On mobile a sticky bottom bar keeps total + Create/Save
 * in reach in both views; it switches back to the form on submit so
 * validation errors / the delivery-code share card are visible.
 */
export function InvoicePreviewToggle({
  isEdit = false,
  children,
}: {
  isEdit?: boolean;
  children: ReactNode;
}) {
  const [view, setView] = useState<"form" | "preview">("form");

  const items = useStore((state) => state.items);
  const editingIndex = useStore((state) => state.editingIndex);
  const isSubmitting = useStore((state) => state.preview.isSubmitting);
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const submitDisabled =
    isSubmitting || items.length === 0 || editingIndex !== null;
  const submitLabel = isEdit ? "Save Invoice" : "Create Invoice";

  return (
    <div className="pb-24 lg:pb-0">
      {/* Form | Preview toggle — all screen sizes */}
      <div
        role="tablist"
        aria-label="Invoice form or preview"
        className="sticky top-14 z-40 mx-auto grid w-full max-w-md grid-cols-2 gap-1 rounded-xl border bg-background/95 p-1 backdrop-blur"
      >
        {(
          [
            { value: "form", label: "Form" },
            { value: "preview", label: "Preview" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`invoice-tab-${tab.value}`}
            aria-selected={view === tab.value}
            aria-controls={`invoice-panel-${tab.value}`}
            onClick={() => setView(tab.value)}
            className={cn(
              "min-h-11 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              view === tab.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {tab.label}
            {tab.value === "preview" && items.length > 0 && (
              <span className="tabular-nums">
                {" "}
                · {currencyFormatter.format(total)}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Form view: previous layout, unchanged */}
      <div
        role="tabpanel"
        id="invoice-panel-form"
        aria-labelledby="invoice-tab-form"
        className={cn("mt-5", view !== "form" && "hidden")}
      >
        {children}
      </div>

      {/* Preview view: full-width centred sheet, desktop + mobile */}
      <div
        role="tabpanel"
        id="invoice-panel-preview"
        aria-labelledby="invoice-tab-preview"
        className={cn("mt-5", view !== "preview" && "hidden")}
      >
        <div className="mx-auto w-full max-w-3xl">
          <InvoicePreview />
          <div className="mt-4 hidden gap-3 lg:flex">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => setView("form")}
            >
              <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
              Back to Form
            </Button>
            <Button
              type="submit"
              form="invoice-form"
              className="min-h-11 flex-1"
              disabled={submitDisabled}
              onClick={() => setView("form")}
            >
              {isSubmitting ? (
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Plus className="mr-2 size-4" aria-hidden="true" />
              )}
              {submitLabel}
            </Button>
          </div>
          {editingIndex !== null && (
            <p className="mt-2 hidden text-center text-xs font-medium text-primary lg:block">
              Save or cancel the item edit in the form to continue.
            </p>
          )}
        </div>
      </div>

      {/* Mobile sticky total + submit bar (both views) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Total · {items.length} {items.length === 1 ? "item" : "items"}
            </p>
            <p className="truncate text-lg font-bold tabular-nums leading-tight">
              {currencyFormatter.format(total)}
            </p>
          </div>
          <Button
            type="submit"
            form="invoice-form"
            className="min-h-12 flex-1 text-base"
            disabled={submitDisabled}
            onClick={() => setView("form")}
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="mr-2 size-4" aria-hidden="true" />
            )}
            {submitLabel}
          </Button>
        </div>
        {editingIndex !== null && (
          <p className="mx-auto mt-1.5 max-w-7xl text-center text-xs font-medium text-primary">
            Save or cancel the item edit to continue.
          </p>
        )}
      </div>
    </div>
  );
}
