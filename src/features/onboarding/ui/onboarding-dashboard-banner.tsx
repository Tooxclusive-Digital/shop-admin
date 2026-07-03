// features/onboarding/ui/onboarding-dashboard-banner.tsx
"use client";

import { useRouter } from "next/navigation";
import { Rocket } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";

export function OnboardingDashboardBanner() {
  const router = useRouter();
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
    <div className="relative flex flex-col gap-3 px-4 py-3 mt-3 mb-3 border rounded-2xl sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center min-w-0 gap-3">
        <Rocket className="w-6 h-6 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="font-medium truncate text-md">
            Finish setting up your store — {completedTasks} of {totalTasks}{" "}
            steps done
          </p>
          <Progress
            value={progressPercentage}
            className="h-1 mt-1.5 max-w-[260px]"
          />
        </div>
      </div>

      <Button onClick={() => router.push("/onboarding")}>Continue setup</Button>
    </div>
  );
}
