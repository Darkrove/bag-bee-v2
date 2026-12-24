import { notFound, redirect } from "next/navigation";

import { getInvoiceById } from "@/actions/fetch-invoice-by-id";
import { DashboardHeader } from "@/components/dashboard/header";
import { InvoiceForm } from "@/components/forms/invoice-form"
import { InvoicePreviewToggle } from "@/components/forms/invoice-preview-toggle";
import { ProductForm } from "@/components/forms/product-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";
import { constructMetadata } from "@/lib/utils";

interface Props {
  params: {
    billid: string;
  };
}

export const metadata = constructMetadata({
  title: "Edit Invoice | Famous Bag",
  description: "Edit invoice.",
});

export default async function EditInvoicePage({
  params: { billid },
}: Props) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/login");

  const id = Number(billid);
  if (!Number.isInteger(id) || id < 1) notFound();

  const result = await getInvoiceById(id);
  if (
    result.status !== "success" ||
    !result.invoice ||
    !result.invoiceItems
  ) {
    notFound();
  }

  const invoice = {
    ...result.invoice,
    items: result.invoiceItems.map((item) => ({
      code: item.code,
      productCategory: item.productCategory,
      quantity: item.quantity,
      price: item.price,
      amount: item.amount,
      profit: item.profit,
      note: item.note,
      dealerCode: item.dealerCode,
    })),
  };

  return (
    <>
      <DashboardHeader
        heading={`Edit Invoice #${invoice.id}`}
        text="Update invoice details, items, or issue date."
      />
      <InvoicePreviewToggle isEdit>
      <section className="grid items-center gap-6">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader className="flex w-full flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xl font-bold md:text-2xl">
                Choose Product
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ProductForm />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex w-full flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xl font-bold md:text-2xl">
                Edit Invoice
              </CardTitle>
            </CardHeader>
            <CardContent>
              <InvoiceForm invoice={invoice} />
            </CardContent>
          </Card>
        </div>
      </section>
      </InvoicePreviewToggle>
    </>
  );
}
