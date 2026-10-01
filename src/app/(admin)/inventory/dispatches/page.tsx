import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DispatchesClient } from "@/features/inventory/dispatches/ui/dispatches-client";

const page = () => (
  <>
    <PageHeader
      title="Dispatches"
      description="Manage outgoing stock dispatches and fulfilment."
      tooltip="Orders land here when they're ready to ship. Pending = waiting to be packed and sent. Dispatched = on its way. Cancelled = no longer going out."
    />
    <PlanGate feature="dispatch" featureName="Dispatches">
      <DispatchesClient />
    </PlanGate>
  </>
);

export default page;
