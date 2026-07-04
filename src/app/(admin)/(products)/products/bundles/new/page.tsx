import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { BundleFormPage } from "@/features/products/bundles/ui/bundle-form-page";

export default function NewBundlePage() {
  return (
    <PlanGate feature="bundles" featureName="Bundles">
      <BundleFormPage />
    </PlanGate>
  );
}
