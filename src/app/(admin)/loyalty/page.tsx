import { LoyaltyClient } from "@/features/loyalty/ui/loyalty-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

export default function LoyaltyPage() {
  return (
    <PlanGate feature="loyaltyProgram" featureName="Loyalty Program">
      <LoyaltyClient />
    </PlanGate>
  );
}
