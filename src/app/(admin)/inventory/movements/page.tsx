import PageHeader from "@/shared/ui/page-header";
import LedgerClient from "@/features/inventory/movements/ui/ledger-client";
import { ReportsButton } from "@/features/reports/ui/reports-button";

// Where stock went, what was lost, what sold without stock, and how long
// what's left will last.
const REPORT_KEYS = [
  "stock_period",
  "stock_losses",
  "oversold_stock",
  "stock_cover",
];

const page = () => (
  <>
    <PageHeader title="Stock Movements">
      <ReportsButton
        keys={REPORT_KEYS}
        backTo={{ href: "/inventory/movements", label: "Stock Movements" }}
      />
    </PageHeader>
    <LedgerClient />
  </>
);

export default page;
