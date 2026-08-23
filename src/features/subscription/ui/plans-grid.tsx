// features/subscriptions/components/plans-grid.tsx
"use client";

import { SectionHeading } from "@/shared/ui/section-heading";
import { Button } from "@/shared/ui/button";
import { Users, Store, Zap, Headset } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SubscriptionPlan } from "../types/subscriptions.types";
import { isEnterprisePlan } from "../config/plan-tier";

type Props = {
  plans: SubscriptionPlan[];
  currentPlanId?: string;
};

export function PlansGrid({ plans, currentPlanId }: Props) {
  const filtered = plans.filter(
    (p) => !isEnterprisePlan(p.name) && p.name !== "Free",
  );
  const currentPlan = plans.find((p) => p.id === currentPlanId);

  return (
    <div className="space-y-4">
      <SectionHeading>Upgrade your plan</SectionHeading>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isCurrent={currentPlanId === plan.id}
            isDowngrade={
              !!currentPlan &&
              currentPlanId !== plan.id &&
              plan.monthlyPriceNGN < currentPlan.monthlyPriceNGN
            }
          />
        ))}
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  isCurrent,
  isDowngrade,
}: {
  plan: SubscriptionPlan;
  isCurrent: boolean;
  isDowngrade: boolean;
}) {
  const f = plan.features;

  return (
    <div
      className={cn(
        "rounded-lg border p-5 space-y-4 relative",
        isCurrent && "border-primary ring-2 ring-primary/20",
      )}
    >
      {isCurrent && (
        <div className="absolute -top-2.5 left-4">
          <span className="text-xs font-medium bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
            Current plan
          </span>
        </div>
      )}

      <div className="space-y-1">
        <p className="font-semibold">{plan.name}</p>
        <p className="text-2xl font-bold">
          ₦{plan.monthlyPriceNGN.toLocaleString()}
          <span className="text-xs font-normal text-muted-foreground">
            /month
          </span>
        </p>
        {plan.annualPriceNGN > 0 && (
          <p className="text-xs text-muted-foreground">
            ₦{plan.annualPriceNGN.toLocaleString()}/year (save{" "}
            {Math.round(
              ((plan.monthlyPriceNGN * 12 - plan.annualPriceNGN) /
                (plan.monthlyPriceNGN * 12)) *
                100,
            )}
            %)
          </p>
        )}
      </div>

      <ul className="space-y-1.5 text-xs text-muted-foreground">
        <QuotaItem
          icon={Users}
          label={`${f.maxTeamMembers.toLocaleString()} team members`}
        />
        <QuotaItem
          icon={Store}
          label={`${f.maxStores.toLocaleString()} store${f.maxStores === 1 ? "" : "s"}`}
        />
        <QuotaItem
          icon={Zap}
          label={`${plan.monthlyCredits.toLocaleString()} credits/month`}
        />
        {f.prioritySupport && (
          <QuotaItem icon={Headset} label="Priority support" />
        )}
      </ul>

      <Button
        className="w-full"
        variant={isCurrent ? "outline" : "default"}
        disabled={isCurrent}
        size="sm"
      >
        {isCurrent ? "Current plan" : isDowngrade ? "Downgrade" : "Upgrade"}
      </Button>
    </div>
  );
}

function QuotaItem({
  icon: Icon,
  label,
}: {
  icon: typeof Users;
  label: string;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <Icon className="h-3 w-3 shrink-0 text-primary" />
      {label}
    </li>
  );
}
