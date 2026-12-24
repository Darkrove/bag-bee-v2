"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, Plus } from "lucide-react";

import {
  InvoiceForm,
  type InvoiceFormInvoice,
} from "@/components/forms/invoice-form";
import { ProductForm } from "@/components/forms/product-form";
import { InvoicePreview } from "@/components/invoice/invoice-preview";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, currencyFormatter } from "@/lib/utils";
import { useStore } from "@/store/useStore";

/**
 * Create/Edit Invoice layout, modelled on the reference Metro shared:
 * left column = Header (customer search or manual details), payment
 * mode + warranty, then item lines with an "+ Add Item" button opening
 * a modal for the item fields; right column = live invoice preview
 * (sticky) with a Hide/Show Preview toggle on desktop. On mobile the
 * form and preview become Form | Preview tabs, the item modal is
 * near-full-screen, and a sticky bottom bar keeps the total and
 * Create/Save button in reach.
 *
 * Both columns stay mounted when hidden (CSS only), so switching tabs
 * or toggling the preview never loses form state.
 */
export function InvoiceWorkspace({
  invoice,
}: {
  invoice?: InvoiceFormInvoice;
}) {
  const [showPreview, setShowPreview] = useState(true);
  const [mobileTab, setMobileTab] = useState<"form" | "preview">("form");

  const items = useStore((state) => state.items);
  const editingIndex = useStore((state) => state.editingIndex);
  const setEditingIndex = useStore((state) => state.setEditingIndex);
  const itemModalOpen = useStore((state) => state.itemModalOpen);
  const setItemModalOpen = useStore((state) => state.setItemModalOpen);
  const isSubmitting = useStore((state) => state.preview.isSubmitting);
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const submitDisabled =
    isSubmitting || items.length === 0 || editingIndex !== null;

  const title = invoice ? `Edit Invoice #${invoice.id}` : "Create Invoice";
  const subtitle = invoice
    ? "Update invoice details, items, or issue date."
    : "Enter customer details, payment and warranty, then add items.";

  return (
    <div className="pb-24 lg:pb-0">
      {/* Header with actions, like the reference */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="font-heading text-2xl font-semibold">{title}</h1>
          <p className="text-base text-muted-foreground">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="hidden min-h-11 lg:inline-flex"
          aria-pressed={showPreview}
          onClick={() => setShowPreview((value) => !value)}
        >
          {showPreview ? (
            <EyeOff className="mr-2 size-4" aria-hidden="true" />
          ) : (
            <Eye className="mr-2 size-4" aria-hidden="true" />
          )}
          {showPreview ? "Hide Preview" : "Show Preview"}
        </Button>
      </div>

      {/* Mobile Form | Preview tabs */}
      <div
        role="tablist"
        aria-label="Invoice form or preview"
        className="sticky top-14 z-40 -mx-1 mt-4 grid grid-cols-2 gap-1 rounded-xl border bg-background/95 p-1 backdrop-blur lg:hidden"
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
            aria-selected={mobileTab === tab.value}
            aria-controls={`invoice-panel-${tab.value}`}
            onClick={() => setMobileTab(tab.value)}
            className={cn(
              "min-h-11 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              mobileTab === tab.value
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

      <div
        className={cn(
          "mt-5 grid items-start gap-6",
          showPreview
            ? "lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)]"
            : "lg:mx-auto lg:max-w-3xl",
        )}
      >
        {/* Left: form sections */}
        <div
          role="tabpanel"
          id="invoice-panel-form"
          aria-labelledby="invoice-tab-form"
          className={cn(
            "min-w-0 space-y-6",
            mobileTab !== "form" && "hidden lg:block",
          )}
        >
          <Card>
            <CardContent className="pt-6">
              <InvoiceForm invoice={invoice} />
            </CardContent>
          </Card>
        </div>

        {/* Right: sticky live preview */}
        <div
          role="tabpanel"
          id="invoice-panel-preview"
          aria-labelledby="invoice-tab-preview"
          className={cn(
            "min-w-0 lg:sticky lg:top-20",
            mobileTab !== "preview" && "hidden lg:block",
            !showPreview && "lg:hidden",
          )}
        >
          <InvoicePreview />
        </div>
      </div>

      {/* Add/Edit Item modal — item fields live here, not in the column */}
      <Dialog
        open={itemModalOpen}
        onOpenChange={(open) => {
          setItemModalOpen(open);
          if (!open) {
            // Closing without saving discards the edit in progress.
            setEditingIndex(null);
          }
        }}
      >
        <DialogContent
          className="h-[100dvh] max-h-[100dvh] w-full max-w-none overflow-y-auto rounded-none p-4 sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-lg sm:p-6"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document
              .querySelector<HTMLElement>("[data-item-first-field]")
              ?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById("add-item-button")?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {editingIndex !== null
                ? `Edit Item ${editingIndex + 1}`
                : "Add Item"}
            </DialogTitle>
            <DialogDescription>
              Select the product category and dealer, then enter quantity,
              price and code.
            </DialogDescription>
          </DialogHeader>
          {itemModalOpen && <ProductForm />}
        </DialogContent>
      </Dialog>

      {/* Mobile sticky total + submit bar */}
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
            onClick={() => {
              // If validation fails, the errors live in the form panel —
              // switch to it so Metro can see what to fix. On success the
              // form panel is also where the delivery-code share appears.
              setMobileTab("form");
            }}
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="mr-2 size-4" aria-hidden="true" />
            )}
            {invoice ? "Save Invoice" : "Create Invoice"}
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
