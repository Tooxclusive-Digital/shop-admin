import PageHeader from "@/shared/ui/page-header";
import LedgerClient from "@/features/inventory/movements/ui/ledger-client";

const page = () => (
  <>
    <PageHeader
      title="Stock Movements"
      description="View the history of stock changes across all your products."
      tooltip="Deductions = stock that left with a fulfilled order or a till sale. Reservations = stock held for an order not yet fulfilled. Releases = held stock freed again, such as when an order is cancelled. Adjustments = manual changes and counts."
    />
    <LedgerClient />
  </>
);

export default page;
