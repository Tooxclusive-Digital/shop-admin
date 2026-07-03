import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { BarcodesClient } from "@/features/products/barcodes/ui/barcodes-client";

const page = () => (
  <>
    <PageHeader
      title="Barcodes"
      description="Generate and print barcodes for all product variants in this store."
    />
    <PlanGate feature="barcodes" featureName="Barcodes">
      <BarcodesClient />
    </PlanGate>
  </>
);

export default page;
