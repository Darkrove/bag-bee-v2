"use client";

import type { InvoiceData } from "@/actions/fetch-invoices";
import { columns } from "@/components/sales/columns";
import { DataTable } from "@/components/sales/data-table";

export function InvoiceDataTable({
  data,
  canEdit,
}: {
  data: InvoiceData[];
  canEdit: boolean;
}) {
  return <DataTable columns={columns(canEdit)} data={data} />;
}
