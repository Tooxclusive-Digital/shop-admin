import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { BundlesClient } from "@/features/products/bundles/ui/bundles-client";

export default function BundlesPage() {
  return (
    <PlanGate feature="bundles" featureName="Bundles">
      <BundlesClient />
    </PlanGate>
  );
}
