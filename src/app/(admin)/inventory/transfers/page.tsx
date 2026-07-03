import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import InventoryTransferClient from "@/features/inventory/transfer/ui/invertory-transfer-client";

const page = () => (
  <>
    <PageHeader
      title="Transfers"
      description="Move stock between locations with transfer orders."
    />
    <PlanGate feature="multiLocation" featureName="Transfers">
      <InventoryTransferClient />
    </PlanGate>
  </>
);

export default page;
