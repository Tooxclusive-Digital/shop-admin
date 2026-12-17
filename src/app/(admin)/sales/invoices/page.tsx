import { InvoiceClient } from "@/features/finance/invoices/ui/invoice-client";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

export default function Page() {
  return (
    <PlanGate feature="invoicing" featureName="Invoices">
      <InvoiceClient />
    </PlanGate>
  );
}
