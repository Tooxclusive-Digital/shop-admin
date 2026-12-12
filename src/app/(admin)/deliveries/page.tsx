import { Suspense } from "react";
import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DeliveriesClient } from "@/features/deliveries/ui/deliveries-client";

// The client reads ?tab (its Reports tab), and useSearchParams needs a
// Suspense boundary above it.
const page = () => (
  <>
    <PageHeader title="Deliveries" />
    <PlanGate feature="deliveries" featureName="Deliveries">
      <Suspense>
        <DeliveriesClient />
      </Suspense>
    </PlanGate>
  </>
);

export default page;
