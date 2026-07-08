import OrdersClient from "@/features/orders/ui/orders-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    <PlanGate feature="orders" featureName="Orders">
      <OrdersClient />
    </PlanGate>
  );
};

export default page;
