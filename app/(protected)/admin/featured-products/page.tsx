import { fetchInvoices } from "@/actions/fetch-invoices";
import { getStoreYearDateRange } from "@/lib/store-date";
import { getEntityMonthlyPerformance } from "@/lib/performance";
import LayoutHeader from "@/components/dashboard/header";
import { FeaturedPerformanceCards } from "@/components/dashboard/featured-performance-cards";

export default async function FeaturedProductsAdminPage() {
  const { from, to } = getStoreYearDateRange();

  const result = await fetchInvoices(from, to);
  const rows = getEntityMonthlyPerformance(result, "productCategory");

  return (
    <>
      <LayoutHeader
        heading="Featured Products"
        text="View month-by-month performance for all product categories."
      />
      <FeaturedPerformanceCards entityLabel="Product Category" rows={rows} />
    </>
  );
}
