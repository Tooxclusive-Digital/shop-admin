import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DeliveriesClient } from "@/features/deliveries/ui/deliveries-client";

const page = () => (
  <>
    <PageHeader title="Deliveries" />
    <PlanGate feature="deliveries" featureName="Deliveries">
      <DeliveriesClient />
    </PlanGate>
  </>
);

export default page;
