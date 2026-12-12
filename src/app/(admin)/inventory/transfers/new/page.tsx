import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { NewTransferPage } from "@/features/inventory/transfer/ui/new-transfer-client";

type PageProps = {
  // ?from=<locationId>: the inventory tab it was opened from. With ?to
  // and ?suggested=1, a Rebalance Suggestions route, whose window
  // (?since, ?until, ?storeId) fills in its items.
  searchParams: Promise<{
    from?: string;
    to?: string;
    suggested?: string;
    since?: string;
    until?: string;
    storeId?: string;
  }>;
};

const page = async ({ searchParams }: PageProps) => {
  const { from, to, suggested, since, until, storeId } = await searchParams;
  return (
    <PlanGate feature="multiLocation" featureName="Transfers">
      <NewTransferPage
        initialFromLocationId={from}
        initialToLocationId={to}
        suggested={suggested === "1" ? { since, until, storeId } : undefined}
      />
    </PlanGate>
  );
};

export default page;
