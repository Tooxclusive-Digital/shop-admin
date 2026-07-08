// features/subscriptions/components/plan-gate.tsx
"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { usePlanFeature } from "../hooks/use-plan-feature";
import {
  describeRequiredPlan,
  type PlanFeatureKey,
  type PlanName,
} from "../config/plan-features.map";
import { cn } from "@/lib/utils";

interface PlanGateProps {
  feature: PlanFeatureKey;
  children: React.ReactNode;
  mode?: "hide" | "lock";
  className?: string;
  featureName?: string;
}

export function PlanGate({
  feature,
  children,
  mode = "lock",
  className,
  featureName,
}: PlanGateProps) {
  const { hasAccess, isLoading, currentPlan, requiredPlan, isSuspended } =
    usePlanFeature(feature);
  const router = useRouter();

  if (isLoading) return null;
  if (hasAccess) return <>{children}</>;
  if (mode === "hide") return null;

  const requiredPlanLabel = describeRequiredPlan(requiredPlan as PlanName);

  const title = isSuspended
    ? "Your subscription has lapsed"
    : featureName
      ? `${featureName} requires the ${requiredPlanLabel}`
      : `Requires the ${requiredPlanLabel}`;
  const subtitle = isSuspended
    ? "Renew your subscription to restore access."
    : featureName
      ? `Upgrade to the ${requiredPlanLabel} to unlock ${featureName}.`
      : `You're on the ${currentPlan} plan. Upgrade to unlock this feature.`;

  return (
    <div
      className={cn(
        "relative min-h-80 flex items-center justify-center rounded-xl overflow-hidden border border-border bg-sidebar",
        className,
      )}
    >
      {/* Blurred preview */}
      <div className="absolute inset-0 opacity-25 pointer-events-none select-none blur-sm">
        {children}
      </div>

      {/* Gate card */}
      <div className="relative z-10 flex flex-col items-center max-w-xs gap-5 p-8 text-center">
        <div className="flex items-center justify-center w-12 h-12 border rounded-full bg-primary/10 border-primary/20">
          <Lock className="w-5 h-5 text-primary" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[15px] font-semibold text-foreground">{title}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        </div>

        <Button
          onClick={() => router.push("/billing/plans")}
          size="sm"
          className="px-5"
        >
          {isSuspended ? "Renew subscription" : `Upgrade to ${requiredPlan}`}
        </Button>
      </div>
    </div>
  );
}
