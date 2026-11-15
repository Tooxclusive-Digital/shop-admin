import { LiveViewClient } from "@/features/analytics/live/ui/live-view-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    <PlanGate feature="analyticsDeep" featureName="Live view">
      <LiveViewClient />
    </PlanGate>
  );
};

export default page;
