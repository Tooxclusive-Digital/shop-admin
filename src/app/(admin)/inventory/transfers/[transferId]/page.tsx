import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { TransferDetailClient } from "@/features/inventory/transfer/ui/transfer-detail-client";

type PageParams = { transferId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { transferId } = await params;
  return (
    <PlanGate feature="multiLocation" featureName="Transfers">
      <TransferDetailClient transferId={transferId} />
    </PlanGate>
  );
};

export default page;
