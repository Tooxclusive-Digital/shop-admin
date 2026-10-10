// features/subscriptions/hooks/use-plan-feature.ts
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useGetMySubscription } from "./use-subscriptions";
import {
  planHasFeature,
  isSubscriptionUsable,
  FEATURE_MIN_PLAN,
  type PlanFeatureKey,
} from "../config/plan-features.map";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";

export function usePlanFeature(feature: PlanFeatureKey) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: subscription, isLoading } = useGetMySubscription(
    session,
    axios,
  );

  // Trial gets everything
  if (subscription?.status === "trialing") {
    return {
      hasAccess: true,
      isLoading,
      currentPlan: subscription.plan.name,
      requiredPlan: FEATURE_MIN_PLAN[feature],
      isTrialing: true,
      isSuspended: false,
    };
  }

  const planName = subscription?.plan.name ?? "Free";
  const subscriptionUsable = isSubscriptionUsable(subscription);

  const hasAccess = subscriptionUsable && planHasFeature(planName, feature);

  return {
    hasAccess,
    isLoading,
    currentPlan: planName,
    requiredPlan: FEATURE_MIN_PLAN[feature],
    isTrialing: false,
    // Access failed because the subscription itself has lapsed, not
    // because the plan tier is too low — the gate copy should say so.
    isSuspended: !subscriptionUsable,
  };
}

/**
 * Whether the store picked in the top-bar switcher takes bookings.
 * Bookings are per store: a company with a shop and a salon sees them on
 * the salon only. Independent of plan tier and storefront theme.
 */
export function useBookingsEnabled() {
  const { activeStoreId } = useStoreScope();
  const { data: stores, isLoading } = useAccessibleStores();
  const store = stores?.find((s) => s.id === activeStoreId);
  return {
    bookingsEnabled: store?.bookingsEnabled === true,
    isLoading: isLoading || !activeStoreId,
  };
}
