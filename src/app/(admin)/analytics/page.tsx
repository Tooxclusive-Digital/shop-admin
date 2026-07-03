import { AnalyticsClient } from "@/features/analytics/core/ui/analytics-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    <PlanGate feature="analyticsDeep" featureName="Analytics">
      <AnalyticsClient />
    </PlanGate>
  );
};

export default page;
