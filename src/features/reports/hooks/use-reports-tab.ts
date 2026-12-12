"use client";

import { useSearchParams } from "next/navigation";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";

/**
 * Whether a page shows its stock reports as a Reports tab, as Expenses
 * does: Enterprise has them in the reports hub, everyone else reaches
 * them on the page they're about. Only for people who can run stock
 * reports. A report's back button returns with ?tab=reports, so the page
 * opens on that tab. The page needs a Suspense boundary (useSearchParams).
 */
export function useReportsTab() {
  const axios = useAxiosAuth();
  const { permissions, session } = useAuthPermissions();
  const searchParams = useSearchParams();
  const { data: subscription } = useGetMySubscription(session, axios);

  return {
    show:
      (permissions.includes("reports.read") ||
        permissions.includes("reports.inventory")) &&
      !isEnterprisePlan(subscription?.plan?.name),
    startOnReports: searchParams.get("tab") === "reports",
  };
}
