// features/subscriptions/components/plans-client.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/back-button";
import { isEnterprisePlan } from "../config/plan-tier";
import { useGetMySubscription } from "../hooks/use-subscriptions";
import { PlanPicker } from "./plan-picker";

export default function PlansClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { data: subscription, isLoading: subscriptionLoading } =
    useGetMySubscription(session, axios);

  if (authStatus === "loading" || subscriptionLoading) return <Loading />;

  // Enterprise is negotiated, not self-serve — it never appears as a
  // purchasable card here. A company already on Enterprise has nothing to
  // act on this screen, so it sends them back to billing instead.
  const isEnterpriseUser = isEnterprisePlan(subscription?.plan.name ?? "");

  if (isEnterpriseUser) {
    return (
      <div className="space-y-8">
        <BackButton href="/billing" label="Back to billing" />
        <div className="rounded-2xl border p-10 text-center space-y-2 max-w-md mx-auto">
          <p className="text-lg font-bold">You&apos;re on Enterprise</p>
          <p className="text-sm text-muted-foreground">
            Your plan is managed directly — talk to your account manager for
            changes.
          </p>
          <Button asChild className="mt-2">
            <a href="/billing">Back to billing</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <BackButton href="/billing" label="Back to billing" />

      <PageHeader
        title="Choose your plan"
        description="Start with a 14-day free trial. No credit card required."
        tooltip="Choose monthly or yearly billing, then a plan. You can change plan later from Billing."
      />

      <PlanPicker />
    </div>
  );
}
