// features/onboarding/ui/onboarding-stepper.tsx
"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { cn } from "@/lib/utils";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";
import { OnboardingTaskKey } from "../types/onboarding.types";
import { onboardingTaskLabels } from "../config/onboarding-tasks";

const TASK_ORDER: OnboardingTaskKey[] = [
  "online_store_customization",
  "products_added",
  "payment_setup",
  "shipping_setup",
  "tax_review",
];

export function OnboardingStepper() {
  const { data: session } = useSession();
  const { onboarding, isLoading, isError, totalTasks, allCompleted } =
    useOnboardingChecklist();

  if (isLoading) return <Loading />;
  if (isError || !onboarding) return null;

  const entries = TASK_ORDER.filter((key) => key in onboarding).map(
    (key) => [key, onboarding[key]] as [OnboardingTaskKey, boolean],
  );

  const currentIndex = entries.findIndex(([, done]) => !done);

  return (
    <div className="max-w-2xl px-4 py-16 mx-auto">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-semibold">
          Welcome{session?.user?.firstName ? `, ${session.user.firstName}` : ""}{" "}
          👋
        </h1>
        <p className="mt-2 text-muted-foreground">
          {allCompleted
            ? "You've finished setup — you're ready to sell."
            : `Start your sales by doing these ${totalTasks} easy steps.`}
        </p>
      </div>

      <ol>
        {entries.map(([taskKey, completed], index) => {
          const meta = onboardingTaskLabels[taskKey];
          const isCurrent = index === currentIndex;
          const isLast = index === entries.length - 1;

          return (
            <li key={taskKey} className="relative pb-10 pl-16 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute left-[19px] top-10 bottom-0 w-px",
                    completed ? "bg-primary" : "bg-border",
                  )}
                />
              )}

              <span
                className={cn(
                  "absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border text-sm font-medium",
                  completed
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-background border-border text-foreground",
                )}
              >
                {completed ? <Check className="w-5 h-5" /> : index + 1}
              </span>

              <div className="flex items-center justify-between gap-4 pt-1.5">
                <div>
                  <p className="font-medium">{meta?.label ?? taskKey}</p>
                  <p className="text-sm text-muted-foreground">
                    {meta?.description}
                  </p>
                </div>

                {completed ? (
                  <span className="text-sm font-medium shrink-0 text-primary">
                    Done!
                  </span>
                ) : isCurrent ? (
                  <Button asChild size="sm" className="shrink-0">
                    <Link href={meta?.url ?? "#"}>Jump on it</Link>
                  </Button>
                ) : (
                  <Button
                    disabled
                    variant="secondary"
                    size="sm"
                    className="cursor-default shrink-0"
                  >
                    Waiting
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
