import { fetchInvoices } from "@/actions/fetch-invoices";
import { getStoreYearDateRange } from "@/lib/store-date";
import { getEntityMonthlyPerformance } from "@/lib/performance";
import LayoutHeader from "@/components/dashboard/header";
import { FeaturedPerformanceCards } from "@/components/dashboard/featured-performance-cards";

export default async function FeaturedDealersAdminPage() {
  const { from, to } = getStoreYearDateRange();

  const result = await fetchInvoices(from, to);
  const rows = getEntityMonthlyPerformance(result, "dealerCode");

  return (
    <>
      <LayoutHeader
        heading="Featured Dealers"
        text="View month-by-month performance for all dealers."
      />
      <FeaturedPerformanceCards entityLabel="Dealer Code" rows={rows} />
    </>
  );
}
