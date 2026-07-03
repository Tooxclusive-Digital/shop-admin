import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { BarcodesClient } from "@/features/products/barcodes/ui/barcodes-client";

const page = () => {
  return (
    <PlanGate feature="barcodes" featureName="Barcodes">
      <BarcodesClient />
    </PlanGate>
  );
};

export default page;
