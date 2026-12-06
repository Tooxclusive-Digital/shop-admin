import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { DeliveryDetailClient } from "@/features/deliveries/ui/delivery-detail-client";

type PageProps = { params: Promise<{ id: string }> };

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return (
    <PlanGate feature="deliveries" featureName="Deliveries">
      <DeliveryDetailClient id={id} />
    </PlanGate>
  );
}
