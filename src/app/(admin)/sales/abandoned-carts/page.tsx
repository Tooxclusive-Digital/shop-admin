import AbandonedCartsClient from "@/features/abandoned-carts/ui/abandoned-carts-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    <PlanGate feature="abandonedCarts" featureName="Abandoned Carts">
      <AbandonedCartsClient />
    </PlanGate>
  );
};

export default page;
