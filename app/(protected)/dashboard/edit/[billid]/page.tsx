import { notFound, redirect } from "next/navigation";

import { getInvoiceById } from "@/actions/fetch-invoice-by-id";
import { InvoiceWorkspace } from "@/components/forms/invoice-workspace";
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

  return <InvoiceWorkspace invoice={invoice} />;
}
