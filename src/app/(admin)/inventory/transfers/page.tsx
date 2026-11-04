import { PlanGate } from "@/features/subscription/ui/plan-gate";
import InventoryTransferClient from "@/features/inventory/transfer/ui/invertory-transfer-client";

// The header lives in the client, beside its Create transfer button, as
// on Bundles.
const page = () => (
  <PlanGate feature="multiLocation" featureName="Transfers">
    <InventoryTransferClient />
  </PlanGate>
);

export default page;
