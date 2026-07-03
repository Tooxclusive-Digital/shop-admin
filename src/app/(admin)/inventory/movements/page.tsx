import PageHeader from "@/shared/ui/page-header";
import LedgerClient from "@/features/inventory/movements/ui/ledger-client";

const page = () => (
  <>
    <PageHeader
      title="Stock Movements"
      description="View the history of stock changes across all your products."
    />
    <LedgerClient />
  </>
);

export default page;
