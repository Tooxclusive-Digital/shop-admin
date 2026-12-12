import { Suspense } from "react";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import InventoryTransferClient from "@/features/inventory/transfer/ui/invertory-transfer-client";

// The header lives in the client, beside its Create transfer button, as
// on Bundles. The client reads ?tab, and useSearchParams needs a
// Suspense boundary above it or the route opts out of static rendering.
const page = () => (
  <PlanGate feature="multiLocation" featureName="Transfers">
    <Suspense>
      <InventoryTransferClient />
    </Suspense>
  </PlanGate>
);

export default page;
