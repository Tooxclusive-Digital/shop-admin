import { SalesTransactionClient } from "@/features/pos/ui/sales-transaction-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

// The till. Opening it narrows the sidebar to the icon rail
// (config/nav-rail.ts), like the AI Assistant's page.
const page = () => {
  return (
    <PlanGate feature="pos" featureName="POS">
      <SalesTransactionClient />
    </PlanGate>
  );
};

export default page;
