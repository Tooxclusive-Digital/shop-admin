// features/subscriptions/components/plan-gate.tsx
"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { usePlanFeature } from "../hooks/use-plan-feature";
import type { PlanFeatureKey } from "../config/plan-features.map";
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
  const { hasAccess, isLoading, currentPlan, requiredPlan } =
    usePlanFeature(feature);
  const router = useRouter();

  if (isLoading) return null;
  if (hasAccess) return <>{children}</>;
  if (mode === "hide") return null;

  const title = featureName
    ? `${featureName} requires ${requiredPlan}`
    : `${requiredPlan} plan required`;
  const subtitle = featureName
    ? `Upgrade to ${requiredPlan} to unlock ${featureName}.`
    : `You're on the ${currentPlan} plan. Upgrade to unlock this feature.`;

  return (
    <div
      className={cn(
        "relative min-h-[320px] flex items-center justify-center rounded-xl overflow-hidden border border-border bg-sidebar",
        className,
      )}
    >
      {/* Blurred preview */}
      <div className="absolute inset-0 pointer-events-none select-none blur-sm opacity-25">
        {children}
      </div>

      {/* Gate card */}
      <div className="relative z-10 flex flex-col items-center text-center gap-5 p-8 max-w-xs">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 border border-primary/20">
          <Lock className="w-5 h-5 text-primary" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[15px] font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {subtitle}
          </p>
        </div>

        <Button
          onClick={() => router.push("/billing/plans")}
          size="sm"
          className="px-5"
        >
          Upgrade to {requiredPlan}
        </Button>
      </div>
    </div>
  );
}
