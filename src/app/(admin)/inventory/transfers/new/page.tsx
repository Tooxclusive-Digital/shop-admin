import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { NewTransferPage } from "@/features/inventory/transfer/ui/new-transfer-client";

type PageProps = {
  // ?from=<locationId>: the inventory tab it was opened from.
  searchParams: Promise<{ from?: string }>;
};

const page = async ({ searchParams }: PageProps) => {
  const { from } = await searchParams;
  return (
    <PlanGate feature="multiLocation" featureName="Transfers">
      <NewTransferPage initialFromLocationId={from} />
    </PlanGate>
  );
};

export default page;
