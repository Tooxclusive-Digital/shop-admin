"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowRight, Calendar, Rocket, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { ON_PRIMARY } from "@/shared/ui/on-primary";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { SIDEBAR_WIDTH_PX } from "@/features/admin-nav/config/nav-rail";
import { cn } from "@/lib/utils";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";
import { onboardingTaskLabels } from "../config/onboarding-tasks";
import type { OnboardingTaskKey } from "../types/onboarding.types";

// Same order as OnboardingStepper: a consistent path through setup
// rather than whatever order the API's object keys happen to iterate in.
// The backend returns only the tasks that apply to this business, so a
// bookings merchant never sees "add your first products".
const TASK_ORDER: OnboardingTaskKey[] = [
  "online_store_customization",
  "products_added",
  "services_added",
  "payment_setup",
  "shipping_setup",
  "availability_set",
  "tax_review",
];

const HELP_URL =
  "https://cal.com/tooxclusive-cltil1/30min?user=tooxclusive-cltil1&overlayCalendar=true";

/**
 * Setup's next step as a card in the bottom-left corner of Home, in the
 * guided tours' look (TourPlayer's caption card): the brand-blue card,
 * one segment per setup task, then the next task and the same buttons.
 * It replaced the banner across the top of Home (Tyler, 2026-11-17).
 *
 * The × folds it to a pill in the same corner, remembered in this
 * browser, so it can be put away without being lost. Only the owner sees
 * it: setting up the business is their job.
 */
export function OnboardingGuide() {
  const router = useRouter();
  const { data: session } = useSession();
  const [folded, setFolded] = usePersistedState(
    "onboarding-guide:folded",
    false,
  );
  const {
    onboarding,
    isLoading,
    isError,
    totalTasks,
    completedTasks,
    allCompleted,
  } = useOnboardingChecklist();

  if (session?.user?.role !== "owner") return null;
  if (isLoading || isError || !onboarding || allCompleted) return null;
  if (Object.keys(onboarding).length === 0) return null;

  const tasks = TASK_ORDER.filter((key) => key in onboarding).map(
    (key) => [key, onboarding[key]] as [OnboardingTaskKey, boolean],
  );
  const nextKey = tasks.find(([, done]) => !done)?.[0];
  const next = nextKey ? onboardingTaskLabels[nextKey] : null;

  // Just right of the sidebar from md up, as the tours' card sits in its
  // corner; above the tab bar on phones.
  const corner =
    "fixed bottom-20 left-4 z-40 md:bottom-6 md:left-[var(--onboarding-guide-left)]";
  const place = {
    "--onboarding-guide-left": `${SIDEBAR_WIDTH_PX + 24}px`,
  } as React.CSSProperties;

  if (folded) {
    return (
      <button
        type="button"
        onClick={() => setFolded(false)}
        style={place}
        className={cn(
          corner,
          "flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-2xl transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
        )}
      >
        <Rocket aria-hidden className="size-4" />
        Finish setup · {completedTasks} of {totalTasks}
      </button>
    );
  }

  return (
    <section
      aria-label="Complete your onboarding"
      style={place}
      className={cn(
        corner,
        "w-[min(400px,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-2xl",
      )}
    >
      <div className="p-5">
        {/* Which tasks are done, at a glance: one segment a task. */}
        <div className="mb-3 flex items-center gap-3">
          <div aria-hidden className="flex flex-1 gap-1">
            {tasks.map(([key, done]) => (
              <span
                key={key}
                className={
                  done
                    ? "h-1 flex-1 rounded-full bg-primary-foreground"
                    : "h-1 flex-1 rounded-full bg-primary-foreground/25"
                }
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFolded(true)}
            aria-label="Hide setup"
            className="-my-1 -mr-1 rounded-md p-1 text-primary-foreground/75 transition-colors hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-none"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>

        <p className="text-xs font-semibold tracking-wide text-primary-foreground/75 uppercase">
          {completedTasks} of {totalTasks} done
        </p>
        <h2 className="mt-1.5 text-lg leading-snug font-semibold">
          Complete your onboarding
        </h2>
        {next && (
          <p className="mt-1.5 text-[16px] leading-relaxed text-primary-foreground/85">
            Next:{" "}
            <span className="font-semibold text-primary-foreground">
              {next.label}
            </span>
            . {next.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button variant="outline" className={ON_PRIMARY.outline} asChild>
              <a href={HELP_URL} target="_blank" rel="noreferrer">
                <Calendar aria-hidden />
                Get help
              </a>
            </Button>
            <Button variant="outline" className={ON_PRIMARY.outline} asChild>
              <Link href="/onboarding">All steps</Link>
            </Button>
          </div>
          <Button
            className={ON_PRIMARY.solid}
            onClick={() => router.push(next ? next.url : "/onboarding")}
          >
            Resume setup
            <ArrowRight aria-hidden />
          </Button>
        </div>
      </div>
    </section>
  );
}
