// features/subscriptions/components/plans-client.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { CreditCard } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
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
        <BackButton href="/billing" label="Back to plan & billing" />
        <EmptyState
          icon={<CreditCard />}
          title="You're on Enterprise"
          description="We look after this plan with you. Talk to your account manager to change it."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <BackButton href="/billing" label="Back to plan & billing" />

      <PageHeader title="Choose your plan" />

      <PlanPicker />
    </div>
  );
}
