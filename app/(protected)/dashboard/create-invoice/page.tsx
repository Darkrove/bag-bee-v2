import { InvoiceWorkspace } from "@/components/forms/invoice-workspace";
import { constructMetadata } from "@/lib/utils";

export const metadata = constructMetadata({
  title: "Create Invoice | Famous Bag",
  description: "Create a new invoice.",
});

export default function InvoicePage() {
  return <InvoiceWorkspace />;
}
