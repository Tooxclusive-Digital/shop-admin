// features/onboarding/ui/onboarding-dashboard-banner.tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowRight, Calendar, Check, Rocket } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { cn } from "@/lib/utils";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";
import { onboardingTaskLabels } from "../config/onboarding-tasks";
import type { OnboardingTaskKey } from "../types/onboarding.types";

// Same order as OnboardingStepper — a consistent path through setup
// rather than whatever order the API's object keys happen to iterate in.
// Every key that can appear, in display order. The backend returns only
// the ones that apply to this business, and the filter below drops the
// rest — so a bookings merchant never sees "add your first products".
const TASK_ORDER: OnboardingTaskKey[] = [
  "online_store_customization",
  "products_added",
  "services_added",
  "payment_setup",
  "shipping_setup",
  "availability_set",
  "tax_review",
];

// How many upcoming tasks the dashboard preview shows — a compact
// widget, not the full stepper page, so this is deliberately short.
const PREVIEW_COUNT = 3;

export function OnboardingDashboardBanner() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    onboarding,
    isLoading,
    isError,
    totalTasks,
    completedTasks,
    progressPercentage,
    allCompleted,
  } = useOnboardingChecklist();

  // Setting up the business is the owner's job: nobody else can finish it.
  if (session?.user?.role !== "owner") return null;
  if (isLoading || isError || !onboarding || allCompleted) return null;
  if (Object.keys(onboarding).length === 0) return null;

  const entries = TASK_ORDER.filter((key) => key in onboarding).map(
    (key) => [key, onboarding[key]] as [OnboardingTaskKey, boolean],
  );
  const firstIncompleteIndex = entries.findIndex(([, done]) => !done);
  const preview = entries.slice(0, PREVIEW_COUNT);
  const nextTask = entries[firstIncompleteIndex]?.[0]
    ? onboardingTaskLabels[entries[firstIncompleteIndex][0]]
    : null;

  return (
    <div className="relative mt-3 mb-9 overflow-hidden rounded-2xl border">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Rocket className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-md">Complete your onboarding</p>
            <p className="text-sm text-muted-foreground">
              {completedTasks} of {totalTasks} steps done
            </p>
            <Progress
              value={progressPercentage}
              className="mt-2 h-1.5 max-w-[220px]"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" asChild>
            <a
              href="https://cal.com/tooxclusive-cltil1/30min?user=tooxclusive-cltil1&overlayCalendar=true"
              target="_blank"
              rel="noreferrer"
            >
              <Calendar className="h-4 w-4" />
              Get help
            </a>
          </Button>
          <Button
            onClick={() => router.push(nextTask ? nextTask.url : "/onboarding")}
          >
            Resume setup
            <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Compact preview of what's actually involved — the part that was
          missing before: a bare count with no sense of what the steps
          were until clicking through to /onboarding. */}
      <div className="grid grid-cols-1 divide-y border-t bg-muted/30 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {preview.map(([taskKey, completed], index) => {
          const meta = onboardingTaskLabels[taskKey];
          const Icon = meta.icon;
          const isCurrent = index === firstIncompleteIndex;

          return (
            <Link
              key={taskKey}
              href={meta.url}
              className={cn(
                "flex items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                isCurrent && "bg-primary/5",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                  completed
                    ? "border-primary bg-primary text-primary-foreground"
                    : isCurrent
                      ? "border-primary text-primary"
                      : "border-border text-muted-foreground",
                )}
              >
                {completed ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
              </span>
              <span
                className={cn(
                  "truncate text-sm",
                  completed
                    ? "text-muted-foreground line-through"
                    : "font-medium text-foreground",
                )}
              >
                {meta.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
