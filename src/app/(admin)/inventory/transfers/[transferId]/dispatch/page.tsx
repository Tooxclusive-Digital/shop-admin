import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { TransferStepPage } from "@/features/inventory/transfer/ui/transfer-step-page";

type PageProps = { params: Promise<{ transferId: string }> };

const page = async ({ params }: PageProps) => {
  const { transferId } = await params;
  return (
    <PlanGate feature="multiLocation" featureName="Transfers">
      <TransferStepPage transferId={transferId} step="dispatch" />
    </PlanGate>
  );
};

export default page;
