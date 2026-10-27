// features/subscriptions/components/plan-picker.tsx
"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { toast } from "sonner";
import { Users, Store, Zap, Headset, TrendingUp } from "lucide-react";
import { isEnterprisePlan } from "../config/plan-tier";
import { appStoreBillingName } from "../config/billing-provider";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import {
  useGetBillingSummary,
  useGetPlans,
  useGetMySubscription,
  useInitiateSubscription,
  useVerifySubscription,
} from "../hooks/use-subscriptions";
import {
  BILLING_CYCLE_ORDER,
  BILLING_CYCLES,
  effectiveMonthlyRate,
  priceForCycle,
  savingsPercent,
} from "../config/billing-cycle";
import type {
  BillingCycle,
  SubscriptionPlan,
} from "../types/subscriptions.types";
import { usePaystackCheckout } from "../hooks/use-paystack-checkout";
import { PlanComparisonTable } from "./plan-comparison-table";

const BILLING_CYCLE_CHIPS: FilterChip<BillingCycle>[] = BILLING_CYCLE_ORDER.map(
  (cycle) => ({ value: cycle, label: BILLING_CYCLES[cycle].label }),
);

const POPULAR_PLAN = "Growth";

const RENEWS_EVERY: Record<BillingCycle, string> = {
  monthly: "every month",
  quarterly: "every 3 months",
  semiannual: "every 6 months",
  annual: "every year",
};

/**
 * The actual plan-picking UI (filter chips, cards, what-you-gain,
 * comparison table) — extracted so both /billing/plans (a subscriber
 * voluntarily browsing/changing plans) and /trial-ended (a merchant
 * forced here, who should see plans immediately, no extra click) render
 * identical, always-in-sync content. Callers own their own header/back
 * button/copy; this component owns only the picker itself.
 */
export function PlanPicker() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();

  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  // Ticked by default, with the terms beside it; the merchant can untick
  // it before paying, or turn it off later in Billing.
  const [autoRenew, setAutoRenew] = useState(true);
  const [upgradingPlanId, setUpgradingPlanId] = useState<string | null>(null);
  const [downgradeTarget, setDowngradeTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const { data: plans = [], isLoading: plansLoading } = useGetPlans(
    session,
    axios,
  );
  const { data: subscription } = useGetMySubscription(session, axios);
  const { data: billingSummary } = useGetBillingSummary(session, axios);
  const initiateSubscription = useInitiateSubscription(session, axios);
  const verifySubscription = useVerifySubscription(session, axios);
  const { resumeCheckout } = usePaystackCheckout(verifySubscription);

  if (authStatus === "loading" || plansLoading) return <Loading />;

  const visiblePlans = plans.filter(
    (plan) => plan.name !== "Free" && !isEnterprisePlan(plan.name),
  );

  const currentPlanIndex = visiblePlans.findIndex(
    (p) => p.name === subscription?.plan.name,
  );

  const storeName = appStoreBillingName(subscription);
  const offerAutoRenew = !!billingSummary?.autoRenewAvailable && !storeName;

  const runUpgrade = async (planId: string, planName: string) => {
    setUpgradingPlanId(planId);

    try {
      const result = await initiateSubscription.mutateAsync({
        planId,
        billingCycle,
        ...(offerAutoRenew ? { autoRenew } : {}),
      });

      await resumeCheckout(result.accessCode, result.reference, {
        onSuccess: () => {
          toast.success(`You're now on ${planName}!`);
          setUpgradingPlanId(null);
        },
        onPendingConfirmation: () => {
          toast.info(
            "Still confirming your payment — this can take a few minutes for bank transfers. We'll update this automatically.",
          );
        },
        onCancel: () => setUpgradingPlanId(null),
        onError: (message) => {
          toast.error(message);
          setUpgradingPlanId(null);
        },
      });
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : `Failed to upgrade to ${planName}`,
      );
      setUpgradingPlanId(null);
    }
  };

  // Paystack's own hosted checkout has no "are you sure" step of its own,
  // and unlike a genuine accidental tap on Apple's side (see the mobile
  // app's downgrade confirm in plans-screen.tsx), a Paystack downgrade
  // still only *initiates* a checkout rather than charging immediately —
  // but the confirmation is added here too so the two platforms present
  // identical UI/copy for the same decision, rather than one warning and
  // the other not.
  const handleUpgrade = (planId: string, planName: string) => {
    const targetIndex = visiblePlans.findIndex((p) => p.id === planId);
    const isDowngrade =
      currentPlanIndex >= 0 &&
      targetIndex >= 0 &&
      targetIndex < currentPlanIndex;

    if (isDowngrade) {
      setDowngradeTarget({ id: planId, name: planName });
      return;
    }

    runUpgrade(planId, planName);
  };

  return (
    <div className="space-y-8">
      {storeName && (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          Your plan is billed through {storeName}, so it can only be changed
          there. Use {storeName} on the device you subscribed with.
        </p>
      )}

      <div className="flex flex-col items-center gap-4">
        <FilterChips<BillingCycle>
          value={billingCycle}
          onChange={setBillingCycle}
          chips={BILLING_CYCLE_CHIPS}
          wrap
        />

        {offerAutoRenew && (
          <label className="flex max-w-xl cursor-pointer items-start gap-2.5 text-sm">
            <Checkbox
              checked={autoRenew}
              onCheckedChange={(checked) => setAutoRenew(checked === true)}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">Renew automatically by card.</span>
              <span className="text-muted-foreground">
                {` Your card is charged the plan price ${RENEWS_EVERY[billingCycle]}, when each period ends. Turn it off any time in Billing. If you pay by bank transfer, you renew by hand.`}
              </span>
            </span>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {visiblePlans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            billingCycle={billingCycle}
            isPopular={plan.name === POPULAR_PLAN}
            isCurrent={subscription?.plan.name === plan.name}
            isUpgrading={upgradingPlanId === plan.id}
            disabled={upgradingPlanId !== null || storeName !== null}
            onUpgrade={() => handleUpgrade(plan.id, plan.name)}
          />
        ))}
      </div>

      {subscription && (
        <WhatYouGain currentPlan={subscription.plan} plans={visiblePlans} />
      )}

      <div className="space-y-3">
        <p className="text-sm font-semibold text-muted-foreground">
          Compare every plan in detail
        </p>
        <PlanComparisonTable
          plans={visiblePlans}
          currentPlanName={subscription?.plan.name}
          onUpgrade={
            storeName
              ? undefined
              : (planName) => {
                  const target = visiblePlans.find((p) => p.name === planName);
                  if (target) handleUpgrade(target.id, target.name);
                }
          }
        />
      </div>

      <AlertDialog
        open={downgradeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDowngradeTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to a lower plan?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;re currently on {subscription?.plan.name}. Switching to{" "}
              {downgradeTarget?.name} may remove features and lower quotas
              you&apos;re using today.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (downgradeTarget) {
                  runUpgrade(downgradeTarget.id, downgradeTarget.name);
                }
                setDowngradeTarget(null);
              }}
            >
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── What you gain ──────────────────────────────────────────────
// Full-width, below the grid — not squeezed into a card. Shows the
// quota deltas for the next tier up from the merchant's current plan,
// since that's the one upgrade decision most merchants are actually
// weighing.
function WhatYouGain({
  currentPlan,
  plans,
}: {
  currentPlan: SubscriptionPlan;
  plans: SubscriptionPlan[];
}) {
  const currentIndex = plans.findIndex((p) => p.id === currentPlan.id);
  const nextPlan = currentIndex >= 0 ? plans[currentIndex + 1] : undefined;

  if (!nextPlan) return null;

  const gains = gainsOver(nextPlan, currentPlan);
  if (gains.length === 0) return null;

  return (
    <div className="rounded-2xl border bg-primary/5 p-6">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
        <TrendingUp className="h-4 w-4" />
        What you gain moving to {nextPlan.name}
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {gains.map((g) => (
          <li key={g} className="text-sm text-muted-foreground">
            {g}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Plan card ────────────────────────────────────────────────────
// Quota-first: price and the numbers that actually differ between tiers
// (team members, stores, credits, support) are the whole card. There is
// nothing else to disclose behind a modal — almost every feature ships
// to every self-serve tier now.
function PlanCard({
  plan,
  billingCycle,
  isPopular,
  isCurrent,
  isUpgrading,
  disabled,
  onUpgrade,
}: {
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  isPopular: boolean;
  isCurrent: boolean;
  isUpgrading: boolean;
  disabled: boolean;
  onUpgrade: () => void;
}) {
  const monthlyRate = effectiveMonthlyRate(plan, billingCycle);
  const totalForCycle = priceForCycle(plan, billingCycle);
  const saving = savingsPercent(plan, billingCycle);
  const isMultiMonth = BILLING_CYCLES[billingCycle].months > 1;

  return (
    <div
      className={cn(
        "relative rounded-2xl border p-6 flex flex-col gap-5",
        "transition-shadow hover:shadow-md",
        isPopular
          ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary"
          : "border-border",
        isCurrent && "ring-2 ring-primary/30",
      )}
    >
      {isPopular && (
        <div className="absolute -translate-x-1/2 -top-3 left-1/2">
          <span className="inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full shadow bg-primary text-primary-foreground">
            Most popular
          </span>
        </div>
      )}

      {isCurrent && (
        <div className="absolute -top-3 right-4">
          <span className="inline-flex items-center px-3 py-1 text-xs font-semibold text-white bg-green-500 rounded-full shadow">
            Current plan
          </span>
        </div>
      )}

      <div className="space-y-1">
        <p className="text-lg font-bold">{plan.name}</p>
        <p className="text-sm text-muted-foreground">{plan.description}</p>
      </div>

      <div className="space-y-1">
        {isMultiMonth ? (
          <>
            <div className="flex items-end gap-1">
              <span className="text-4xl font-extrabold tracking-tight">
                ₦{totalForCycle.toLocaleString()}
              </span>
              <span className="mb-1 text-sm text-muted-foreground">
                /{BILLING_CYCLES[billingCycle].label.toLowerCase()}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              ₦{monthlyRate.toLocaleString()}/month
              {saving > 0 && (
                <span className="ml-1.5 font-medium text-green-600">
                  Save {saving}%
                </span>
              )}
            </p>
          </>
        ) : (
          <div className="flex items-end gap-1">
            <span className="text-4xl font-extrabold tracking-tight">
              ₦{monthlyRate.toLocaleString()}
            </span>
            <span className="mb-1 text-sm text-muted-foreground">/month</span>
          </div>
        )}
      </div>

      <ul className="flex-1 space-y-2.5">
        <QuotaItem
          icon={Users}
          label={`${plan.features.maxTeamMembers.toLocaleString()} team members`}
        />
        <QuotaItem
          icon={Store}
          label={`${plan.features.maxStores.toLocaleString()} store${plan.features.maxStores === 1 ? "" : "s"}`}
        />
        <QuotaItem
          icon={Zap}
          label={`${plan.monthlyCredits.toLocaleString()} credits/month`}
        />
        {plan.features.prioritySupport && (
          <QuotaItem icon={Headset} label="Priority support" />
        )}
      </ul>

      <div className="pt-2">
        <Button
          className="w-full"
          variant={isPopular && !isCurrent ? "default" : "outline"}
          disabled={disabled || isCurrent}
          isLoading={isUpgrading}
          onClick={onUpgrade}
          size="lg"
        >
          {isCurrent ? "Current plan" : `Get ${plan.name}`}
        </Button>
      </div>
    </div>
  );
}

// Plain-language deltas vs. the merchant's current plan — this is what
// replaced the old feature-comparison modal. Since quotas are the only
// thing that meaningfully differs between tiers now, the "what changes"
// story is just these numbers going up, so it can live inline on the
// card instead of behind a separate detail view.
function gainsOver(
  plan: SubscriptionPlan,
  current: SubscriptionPlan,
): string[] {
  const gains: string[] = [];

  const teamDelta =
    plan.features.maxTeamMembers - current.features.maxTeamMembers;
  if (teamDelta > 0) {
    gains.push(`+${teamDelta.toLocaleString()} more team members`);
  }

  const storeDelta = plan.features.maxStores - current.features.maxStores;
  if (storeDelta > 0) {
    gains.push(
      `+${storeDelta.toLocaleString()} more store${storeDelta === 1 ? "" : "s"}`,
    );
  }

  const creditDelta = plan.monthlyCredits - current.monthlyCredits;
  if (creditDelta > 0) {
    gains.push(`+${creditDelta.toLocaleString()} more credits/month`);
  }

  if (plan.features.prioritySupport && !current.features.prioritySupport) {
    gains.push("Priority support");
  }

  return gains;
}

function QuotaItem({
  icon: Icon,
  label,
}: {
  icon: typeof Users;
  label: string;
}) {
  return (
    <li className="flex items-center gap-2.5 text-sm">
      <Icon className="h-4 w-4 text-primary shrink-0" />
      {label}
    </li>
  );
}
