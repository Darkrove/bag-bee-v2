import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";

import { getCurrentUser } from "@/lib/session";
import LayoutHeader from "@/components/dashboard/header";
import InfoCard from "@/components/dashboard/info-card";
import TransactionsList from "@/components/dashboard/transactions-list";
import DatePicker from "@/components/ui/datepicker";
import { DatePickerProvider } from "@/components/context/datepicker-provider";
import { OverviewContextProvider } from "@/components/context/overview-provider";
import { Data } from "./data";
import TopDataList from "@/components/dashboard/top-data-list";
import { Button } from "@/components/ui/button";
import { RoundButton } from "@/components/ui/round-button";
import { Icons } from "@/components/shared/icons";
import { FloatingButton } from "@/components/ui/floating-button";
import { AreaChartInteractive } from "@/components/charts/area-chart-interactive";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/login");

  return (
    <DatePickerProvider name="transaction">
      <OverviewContextProvider>
        <LayoutHeader
          heading="Admin Panel"
          text="Access only for users with ADMIN role."
          showDatePicker={true}
        />
        <div className="flex min-w-0 flex-col gap-4">
          <div className='*:data-[slot=card]:shadow-xs grid min-w-0 grid-cols-1 gap-4 [&>*]:min-w-0 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card md:grid-cols-2 xl:grid-cols-5'>
            <Data />
          </div>
          <AreaChartInteractive />
          <TransactionsList showRowsNumber={5} />
          <TopDataList />
        </div>
      </OverviewContextProvider>
      <FloatingButton
        title="Create Invoice"
        href="/dashboard/create-invoice"
        iconName="Plus"
      />
    </DatePickerProvider>
  );
}
