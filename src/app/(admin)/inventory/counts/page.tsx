import { Suspense } from "react";
import { StockCountsClient } from "@/features/inventory/counts/ui/stock-counts-client";

// The header lives in the client, beside its New count button. The client
// reads ?tab (its Reports tab), and useSearchParams needs a Suspense
// boundary above it.
const page = () => (
  <Suspense>
    <StockCountsClient />
  </Suspense>
);

export default page;
