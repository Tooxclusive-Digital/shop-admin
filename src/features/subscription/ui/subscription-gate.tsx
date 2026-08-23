"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { useGetMySubscription } from "../hooks/use-subscriptions";
import { isSubscriptionUsable } from "../config/plan-features.map";
import { isEnterprisePlan } from "../config/plan-tier";

// Routes that must stay reachable even when the subscription isn't
// usable — otherwise a locked-out merchant has no way to fix it. /billing
// already renders the right state for lapsed/Enterprise cases, and
// /trial-ended is the dedicated destination for a never-converted trial —
// the gate just needs to get them there, not duplicate that logic.
const ALWAYS_ALLOWED_PREFIXES = ["/billing", "/trial-ended", "/onboarding"];

/**
 * App-shell lockout: previously an expired/no-subscription merchant just
 * hit scattered 403s as they clicked around, with no dedicated "your
 * trial ended" screen. This checks subscription usability once, in one
 * place, and redirects to /billing before the merchant ever sees a broken
 * page — rather than relying on them discovering the lockout piecemeal.
 */
export function SubscriptionGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const pathname = usePathname();

  const { data: subscription, isLoading } = useGetMySubscription(
    session,
    axios,
  );

  const isAllowedRoute = ALWAYS_ALLOWED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  const usable = isSubscriptionUsable(subscription);

  // Enterprise/Custom is billed manually — /billing is where they see
  // bank-transfer details. A lapsed paying customer also goes to
  // /billing to renew. Someone who never converted from trial has no
  // existing plan or billing history to land on, so they get the
  // dedicated /trial-ended page instead — not /billing/plans, which is
  // for a subscriber voluntarily browsing/changing plans.
  const isCustom = isEnterprisePlan(subscription?.plan.name);
  const neverConverted = !!subscription?.trialEndsAt;
  const redirectTo = isCustom
    ? "/billing"
    : neverConverted
      ? "/trial-ended"
      : "/billing";

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    if (isLoading) return;
    if (isAllowedRoute) return;
    if (usable) return;

    router.replace(redirectTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus, isLoading, isAllowedRoute, usable, redirectTo, pathname]);

  // While we don't yet know subscription state, or we're mid-redirect,
  // show a blank loading state rather than flashing the real app content.
  if (authStatus === "authenticated" && !isAllowedRoute) {
    if (isLoading) return <Loading />;
    if (!usable) return <Loading />;
  }

  return <>{children}</>;
}
