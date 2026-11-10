import PageHeader from "@/shared/ui/page-header";
import LedgerClient from "@/features/inventory/movements/ui/ledger-client";

const page = () => (
  <>
    <PageHeader title="Stock Movements" />
    <LedgerClient />
  </>
);

export default page;
