import { getCurrentUser } from "@/lib/session";
import { constructMetadata } from "@/lib/utils";
import { DashboardHeader } from "@/components/dashboard/header";
import TransactionsList from "@/components/dashboard/transactions-list";
import Data from "./data";
import { FloatingButton } from "@/components/ui/floating-button";

export const metadata = constructMetadata({
  title: "Dashboard | Famous Bag",
  description: "Dahboard for analytics and data visualization.",
});

export default async function DashboardPage() {
  const user = await getCurrentUser();

  return (
    <>
      <DashboardHeader
        heading="Dashboard"
        text={`Current Role : ${user?.role}.`}
      />
      <div className="flex min-w-0 flex-col gap-5">
        <div className='*:data-[slot=card]:shadow-xs grid min-w-0 grid-cols-1 gap-4 [&>*]:min-w-0 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card md:grid-cols-2 xl:grid-cols-4'>
          <Data />
        </div>
        <TransactionsList showRowsNumber={10} />
      </div>
      <FloatingButton
        title="Create Invoice"
        href="/dashboard/create-invoice"
        iconName="Plus"
      />
    </>
  );
}
