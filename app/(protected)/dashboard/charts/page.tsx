import { constructMetadata } from "@/lib/utils";
import { RadialChartGrid } from "@/components/charts/radial-chart-grid";
import { DashboardHeader } from "@/components/dashboard/header";
import { PieChartDonut } from "@/components/charts/pie-chart";
import { fetchInvoices } from "@/actions/fetch-invoices";
import { DateFilter } from "@/components/charts/date-filter"

import { getStoreDateString, getStoreYearDateRange } from "@/lib/store-date";

export const metadata = constructMetadata({
  title: "Charts | Famous Bag",
  description: "Charts for analytics and data visualization.",
});

export default async function ChartsPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string }
}) {
  // Get date range from search params or use defaults
  const defaultRange = getStoreYearDateRange();
  const from = searchParams.from || defaultRange.from;
  const to = searchParams.to || getStoreDateString();

  // Fetch data based on date range
  const result = await fetchInvoices(from, to)
  // Function to count transactions per mode
const countTransactionsByMode = (data, mode) =>
  data?.filter((item) => item.paymentMode === mode).length || 0;

// Function to sum total transaction amount per mode
const sumTransactionAmountByMode = (data, mode) =>
  data
    ?.filter((item) => item.paymentMode === mode)
    .reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0) || 0;

// Get transaction stats (count & total amount)
const getTransactionStats = (data) => ({
  cash: {
    count: countTransactionsByMode(data, "cash"),
    totalAmount: sumTransactionAmountByMode(data, "cash"),
  },
  online: {
    count: countTransactionsByMode(data, "online"),
    totalAmount: sumTransactionAmountByMode(data, "online"),
  },
  card: {
    count: countTransactionsByMode(data, "card"),
    totalAmount: sumTransactionAmountByMode(data, "card"),
  },
});

const { cash, online, card } = getTransactionStats(result?.data || []);

  return (
    <>
     <DashboardHeader heading="Charts" text="Charts for analytics."/>
     <DateFilter />
      <div className="flex min-w-0 flex-col gap-5">
        <div className="grid min-w-0 grid-cols-1 gap-4 [&>*]:min-w-0 sm:grid-cols-2 2xl:grid-cols-4">
          <PieChartDonut
            card={card.count}
            cash={cash.count}
            online={online.count}
          />
          <RadialChartGrid
          card={card.totalAmount}
          cash={cash.totalAmount}
          online={online.totalAmount}
          />
        </div>
      </div>
    </>
  );
}
