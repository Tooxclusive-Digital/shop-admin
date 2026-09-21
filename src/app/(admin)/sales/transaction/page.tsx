import { SalesTransactionClient } from "@/features/pos/ui/sales-transaction-client";
import { SalesTransactionGuard } from "@/features/pos/ui/sales-transaction-guard";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    <SalesTransactionGuard>
      <PlanGate feature="pos" featureName="POS">
        <SalesTransactionClient />
      </PlanGate>
    </SalesTransactionGuard>
  );
};

export default page;
