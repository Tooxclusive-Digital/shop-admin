import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DeliveriesClient } from "@/features/deliveries/ui/deliveries-client";
import { ReportsButton } from "@/features/reports/ui/reports-button";

// How each delivery went, then how each rider did. Riders don't run
// reports, so they get no button.
const REPORT_KEYS = ["delivery_details", "delivery_riders"];

const page = () => (
  <>
    <PageHeader title="Deliveries">
      <PlanGate feature="deliveries" mode="hide">
        <ReportsButton
          keys={REPORT_KEYS}
          backTo={{ href: "/deliveries", label: "Deliveries" }}
        />
      </PlanGate>
    </PageHeader>
    <PlanGate feature="deliveries" featureName="Deliveries">
      <DeliveriesClient />
    </PlanGate>
  </>
);

export default page;
