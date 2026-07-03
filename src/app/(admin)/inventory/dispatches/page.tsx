import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DispatchesClient } from "@/features/inventory/dispatches/ui/dispatches-client";

const page = () => (
  <>
    <PageHeader
      title="Dispatches"
      description="Manage outgoing stock dispatches and fulfilment."
    />
    <PlanGate feature="dispatch" featureName="Dispatches">
      <DispatchesClient />
    </PlanGate>
  </>
);

export default page;
