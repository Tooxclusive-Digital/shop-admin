import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DeliverySettings } from "@/features/deliveries/ui/delivery-settings";

const page = () => (
  <PlanGate feature="deliveries" featureName="Deliveries">
    <DeliverySettings />
  </PlanGate>
);

export default page;
