import QuotesClient from "@/features/quotes/ui/quotes-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    <PlanGate feature="quotes" featureName="Quotes">
      <QuotesClient />
    </PlanGate>
  );
};

export default page;
