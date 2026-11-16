// features/onboarding/ui/onboarding-sidebar-widget.tsx
"use client";

import Link from "next/link";
import { Progress } from "@/shared/ui/progress";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";

export function OnboardingSidebarWidget() {
  const {
    onboarding,
    isLoading,
    isError,
    totalTasks,
    completedTasks,
    progressPercentage,
    allCompleted,
  } = useOnboardingChecklist();

  if (isLoading || isError || !onboarding || allCompleted) return null;
  if (Object.keys(onboarding).length === 0) return null;

  return (
    <Link
      href="/onboarding"
      className="block mt-2 mb-1 space-y-2 rounded-lg border p-3 transition-colors hover:bg-muted/50"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold">Finish setup</span>
        <span className="text-[11px] text-muted-foreground">
          {completedTasks}/{totalTasks}
        </span>
      </div>

      <Progress value={progressPercentage} className="h-1" />

      <span className="block text-[12px] font-medium text-primary">
        Continue setup →
      </span>
    </Link>
  );
}
