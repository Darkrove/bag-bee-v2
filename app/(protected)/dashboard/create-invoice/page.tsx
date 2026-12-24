import { Luggage, Receipt } from "lucide-react"

import { DashboardHeader } from "@/components/dashboard/header";
import { constructMetadata } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { InvoiceForm } from "@/components/forms/invoice-form"
import { InvoicePreviewToggle } from "@/components/forms/invoice-preview-toggle"
import { ProductForm } from "@/components/forms/product-form"

export const metadata = constructMetadata({
  title: "Create Invoice | Famous Bag",
  description: "Create a new invoice.",
});

export default function InvoicePage() {
  return (
    <>
      <DashboardHeader heading="Invoice" text="Create a new invoice." />
      <InvoicePreviewToggle>
      <section className="grid items-center gap-6">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader className="flex w-full flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className=" text-xl font-bold  md:text-2xl">
                Choose Product
              </CardTitle>
              <Luggage className="size-6 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <ProductForm />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex w-full flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xl font-bold md:text-2xl">
                New Invoice
              </CardTitle>
              <Receipt className="size-6 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <InvoiceForm />
            </CardContent>
          </Card>
        </div>
      </section>
      </InvoicePreviewToggle>
    </>
  );
}
