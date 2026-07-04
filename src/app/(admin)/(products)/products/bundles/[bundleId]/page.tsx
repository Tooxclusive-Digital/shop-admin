import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { BundleFormPage } from "@/features/products/bundles/ui/bundle-form-page";

type PageParams = { bundleId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { bundleId } = await params;
  return (
    <PlanGate feature="bundles" featureName="Bundles">
      <BundleFormPage bundleId={bundleId} />
    </PlanGate>
  );
};

export default page;
