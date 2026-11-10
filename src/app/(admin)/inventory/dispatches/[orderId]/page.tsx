import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DispatchDetailClient } from "@/features/inventory/dispatches/ui/dispatch-detail-client";

type PageProps = { params: Promise<{ orderId: string }> };

export default async function Page({ params }: PageProps) {
  const { orderId } = await params;
  return (
    <PlanGate feature="dispatch" featureName="Dispatches">
      <DispatchDetailClient orderId={orderId} />
    </PlanGate>
  );
}
