import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { NewManualOrderPage } from "@/features/orders/ui/new-manual-order-client";

const page = () => {
  return (
    <PlanGate feature="orders" featureName="Orders">
      <NewManualOrderPage />
    </PlanGate>
  );
};

export default page;
