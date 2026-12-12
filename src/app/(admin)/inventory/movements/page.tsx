import { Suspense } from "react";
import PageHeader from "@/shared/ui/page-header";
import LedgerClient from "@/features/inventory/movements/ui/ledger-client";

// The client reads ?tab (its Reports tab), and useSearchParams needs a
// Suspense boundary above it.
const page = () => (
  <>
    <PageHeader title="Stock Movements" />
    <Suspense>
      <LedgerClient />
    </Suspense>
  </>
);

export default page;
