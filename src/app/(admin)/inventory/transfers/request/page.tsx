import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { NewTransferPage } from "@/features/inventory/transfer/ui/new-transfer-client";

/** A Sales Lead asking for stock for their shop (docs/transfers/plan.md). */
const page = () => (
  <PlanGate feature="multiLocation" featureName="Transfers">
    <NewTransferPage mode="request" />
  </PlanGate>
);

export default page;
