// app/trial-ended/page.tsx
// Dedicated destination for a merchant whose 14-day trial ran out and was
// never converted — distinct from /billing/plans, which is for a
// merchant voluntarily browsing/changing plans. Renders the plan picker
// directly (no "Choose a plan" link to click through) since they're
// already here specifically to pick one.
import { Clock } from "lucide-react";
import { PlanPicker } from "@/features/subscription/ui/plan-picker";
import { BillingShellHeader } from "@/features/subscription/ui/billing-shell-header";

export const metadata = { title: "Trial ended" };

const page = () => {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-3 py-6 sm:px-6 sm:py-10">
      <BillingShellHeader />

      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex items-center justify-center w-14 h-14 rounded-full bg-muted">
          <Clock className="w-7 h-7 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Your trial has ended
          </h1>
          <p className="max-w-md mx-auto text-sm text-muted-foreground">
            Your 14-day free trial is over. Choose a plan below to keep
            using SalesCenta.
          </p>
        </div>
      </div>

      <PlanPicker />
    </div>
  );
};

export default page;
