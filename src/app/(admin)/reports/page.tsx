import { ReportsHub } from "@/features/reports/ui/reports-hub";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = () => {
  return (
    // mode="lock" rather than "hide": a merchant on a lower plan sees the
    // page with an upgrade prompt, not a blank screen. The catalogue
    // endpoint is deliberately ungated on the backend for the same reason.
    <PlanGate feature="revenueReports" featureName="Reports">
      <ReportsHub />
    </PlanGate>
  );
};

export default page;
