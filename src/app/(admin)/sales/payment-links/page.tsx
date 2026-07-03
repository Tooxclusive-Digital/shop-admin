import { PaymentLinksClient } from "@/features/billing/payment-links/ui/payment-links-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

export default function PaymentLinksPage() {
  return (
    <PlanGate feature="paymentLinks" featureName="Payment Links">
      <PaymentLinksClient />
    </PlanGate>
  );
}
