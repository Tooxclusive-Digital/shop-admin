// features/subscription/components/subscription-banner.tsx
"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { X, AlertTriangle, CreditCard, Clock } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { useGetMySubscription } from "../hooks/use-subscriptions";
import { isEnterprisePlan } from "../config/plan-tier";

export function SubscriptionBanner() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);

  const { data: subscription, isLoading: subLoading } = useGetMySubscription(
    session,
    axios,
  );

  const user = session?.user;

  // ── Don't render while loading or dismissed ───────────────
  if (subLoading || !subscription || dismissed) return null;

  const { status } = subscription;

  // ── Nothing to show for active non-trial ─────────────────
  const { trialDaysLeft, trialActive } = getTrialInfo(subscription.trialEndsAt);
  if (status === "active" && !trialActive) return null;

  // A company can reach "expired" two different ways: a trial that never
  // converted, or a real paid subscription that lapsed past its grace
  // period. currentPeriodEnd is only ever set once a company has had a
  // real billing cycle — use it to tell a lapsed payer from a lapsed trial.
  const wasEverPaid = !!subscription.currentPeriodEnd;
  const isCustom = isEnterprisePlan(subscription.plan.name);

  const config = getBannerConfig(status, trialDaysLeft, wasEverPaid, isCustom);
  if (!config) return null;

  const isDismissible = status === "trialing" || status === "active";
  const canSubscribe = user?.role === "owner";

  return (
    <div
      className={cn(
        "relative flex items-center justify-between gap-3 px-4 py-3 rounded-2xl mb-3 -mt-3",
        "text-sm font-medium w-full",
        config.className,
      )}
    >
      <div className="flex items-center min-w-0 gap-2">
        <config.Icon className="w-4 h-4 shrink-0" />
        <p className="truncate">
          {config.message}
          {!canSubscribe && (
            <span className="ml-1 opacity-70">
              — contact your account owner to upgrade.
            </span>
          )}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          size="sm"
          variant="clean"
          className={cn("h-8 text-sm border-current", config.buttonClassName)}
          onClick={() => router.push(config.href)}
          disabled={!canSubscribe}
        >
          {config.cta}
        </Button>

        {isDismissible && (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="transition-opacity opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Trial info ────────────────────────────────────────────────
function getTrialInfo(trialEndsAt: string | null) {
  if (!trialEndsAt) {
    return { trialDaysLeft: null, trialActive: false };
  }

  const now = new Date();
  const trialEnd = new Date(trialEndsAt);
  const diff = trialEnd.getTime() - now.getTime();

  return {
    trialDaysLeft: Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24))),
    trialActive: diff > 0,
  };
}

// ── Banner config per status ──────────────────────────────────
function getBannerConfig(
  status: string,
  trialDaysLeft: number | null,
  wasEverPaid: boolean,
  isCustom: boolean,
) {
  switch (status) {
    case "trialing":
      return {
        Icon: Clock,
        href: "/billing/plans",
        message:
          trialDaysLeft !== null && trialDaysLeft <= 3
            ? `⚠️ Your trial ends in ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"}. Upgrade now to keep access.`
            : `Your trial ends in ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"}. Upgrade to keep access.`,
        cta: "Upgrade",
        className:
          trialDaysLeft !== null && trialDaysLeft <= 3
            ? "bg-amber-500 text-white"
            : "bg-primary text-primary-foreground",
        buttonClassName:
          trialDaysLeft !== null && trialDaysLeft <= 3
            ? "border-white text-white hover:bg-amber-600"
            : "border-white text-white hover:bg-primary/90",
      };

    case "past_due":
      return {
        Icon: CreditCard,
        href: "/billing",
        message: isCustom
          ? "Your subscription is past due. Renew by bank transfer to avoid losing access."
          : "Payment failed. Please update your payment method to avoid losing access.",
        cta: isCustom ? "View bank details" : "Fix payment",
        className: "bg-red-500/10 text-red-500 font-bold",
        buttonClassName: "",
      };

    case "expired":
      return {
        Icon: AlertTriangle,
        href: isCustom ? "/billing" : "/billing/plans",
        message: wasEverPaid
          ? isCustom
            ? "Your subscription has lapsed. Renew by bank transfer to restore access."
            : "Your subscription has lapsed. Renew your plan to restore access."
          : "Your trial has expired. Choose a plan to continue using SalesCenta.",
        cta: wasEverPaid
          ? isCustom
            ? "View bank details"
            : "Renew"
          : "Choose a plan",
        className: "bg-red-600 text-white",
        buttonClassName: "border-white text-white hover:bg-red-700",
      };

    case "cancelled":
      return {
        Icon: AlertTriangle,
        href: "/billing/plans",
        message:
          "Your subscription is cancelled. Resubscribe to restore full access.",
        cta: "Resubscribe",
        className: "bg-gray-800 text-white",
        buttonClassName: "border-white text-white hover:bg-gray-900",
      };

    default:
      return null;
  }
}
