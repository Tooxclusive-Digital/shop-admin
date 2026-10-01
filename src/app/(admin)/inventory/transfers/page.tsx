import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import InventoryTransferClient from "@/features/inventory/transfer/ui/invertory-transfer-client";

const page = () => (
  <>
    <PageHeader
      title="Transfers"
      description="Move stock between locations with transfer orders."
      tooltip="Pending = created, not yet sent. In transit = on its way. Completed = arrived at the destination. Cancelled = called off. Each location keeps its own stock count."
    />
    <PlanGate feature="multiLocation" featureName="Transfers">
      <InventoryTransferClient />
    </PlanGate>
  </>
);

export default page;
