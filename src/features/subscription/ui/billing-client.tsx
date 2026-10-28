// features/subscriptions/components/billing-client.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { SectionHeading } from "@/shared/ui/section-heading";
import { Button } from "@/shared/ui/button";
import { format, parseISO, isValid, differenceInDays } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CreditCard,
  Zap,
  Users,
  Store,
  ArrowUpRight,
  RefreshCw,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import {
  useAutoRenewStatus,
  useGetBillingSummary,
  usePaystackManageLink,
  useRenewSubscription,
  useTurnAutoRenewOff,
  useTurnAutoRenewOn,
  useVerifySubscription,
} from "../hooks/use-subscriptions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { StatusBadge } from "./status-badge";
import type { CompanySubscription } from "../types/subscriptions.types";
import { BillingHistory } from "./billing-history";
import { isEnterprisePlan } from "../config/plan-tier";
import { appStoreBillingName } from "../config/billing-provider";
import { EnterpriseBankDetails } from "./enterprise-bank-details";
import { BILLING_CYCLES, priceForCycle } from "../config/billing-cycle";

export default function BillingClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const verifiedRef = useRef(false);

  const {
    data: summary,
    isLoading,
    refetch,
  } = useGetBillingSummary(session, axios);

  const verifySubscription = useVerifySubscription(session, axios);
  const renewSubscription = useRenewSubscription(session, axios);

  // ── Handle return from Paystack ───────────────────────────
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    if (verifiedRef.current) return;

    const subSuccess = searchParams.get("sub");
    const reference =
      searchParams.get("reference") ?? searchParams.get("trxref");

    if (subSuccess !== "success" || !reference) return;

    verifiedRef.current = true;
    window.history.replaceState({}, "", "/billing");

    verifySubscription
      .mutateAsync(reference)
      .then(() => {
        toast.success("Subscription activated! Welcome to SalesCenta.");
        refetch();
      })
      .catch((err: unknown) => {
        toast.error(
          err instanceof Error
            ? err.message
            : "Payment received but activation failed. Please contact support.",
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus]);

  const handleRenew = async () => {
    try {
      const result = await renewSubscription.mutateAsync();
      window.location.href = result.authorizationUrl;
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to initiate renewal",
      );
    }
  };

  if (authStatus === "loading" || isLoading) return <Loading />;

  const {
    subscription,
    topups = [],
    invoices = [],
    autoRenewAvailable = false,
    autoRenewOn = false,
    autoRenewCardOnFile = false,
  } = summary ?? {};

  return (
    <section className="space-y-8 max-w-4xl">
      <PageHeader
        title="Billing"
        description="Manage your subscription and payment history."
        tooltip="Your current plan, what it includes (team members, stores and monthly credits) and every payment you've made."
      />

      {subscription ? (
        <CurrentPlanSection
          subscription={subscription}
          onChangePlan={() => router.push("/billing/plans")}
          onRenew={handleRenew}
          isRenewing={renewSubscription.isPending}
          autoRenewOn={autoRenewOn}
          autoRenewAvailable={autoRenewAvailable}
          autoRenewCardOnFile={autoRenewCardOnFile}
        />
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center space-y-3">
          <p className="text-sm font-medium">No active subscription</p>
          <p className="text-xs text-muted-foreground">
            Choose a plan to unlock all features.
          </p>
          <Button onClick={() => router.push("/billing/plans")}>
            View plans
          </Button>
        </div>
      )}

      <BillingHistory topups={topups} invoices={invoices} isLoading={false} />
    </section>
  );
}

// ── Current plan section — unchanged ─────────────────────────
function CurrentPlanSection({
  subscription,
  onChangePlan,
  onRenew,
  isRenewing,
  autoRenewOn,
  autoRenewAvailable,
  autoRenewCardOnFile,
}: {
  subscription: CompanySubscription;
  onChangePlan: () => void;
  onRenew: () => void;
  isRenewing: boolean;
  autoRenewOn: boolean;
  autoRenewAvailable: boolean;
  autoRenewCardOnFile: boolean;
}) {
  const { plan, status, billingCycle, currentPeriodEnd, trialEndsAt } =
    subscription;

  const endDate = trialEndsAt ?? currentPeriodEnd;
  const daysLeft = endDate
    ? differenceInDays(new Date(endDate), new Date())
    : null;

  const isCustom = isEnterprisePlan(plan.name);
  const isTrialing = status === "trialing";
  const isExpired = ["expired", "cancelled"].includes(status);
  const isPastDue = status === "past_due";
  const storeName = appStoreBillingName(subscription);
  // Card auto-renewal applies to self-serve plans paid through Paystack.
  const selfServePaystack =
    subscription.billingProvider === "paystack" &&
    !isCustom &&
    plan.name !== "Free" &&
    (status === "active" || isPastDue);
  // Paystack charges the card at the period end, so paying now as well
  // would charge twice; the backend refuses it too.
  const renewsByItself = autoRenewOn && status === "active";

  const formattedEnd = (iso: string | null) => {
    if (!iso) return "—";
    const d = parseISO(iso);
    return isValid(d) ? format(d, "MMM d, yyyy") : iso;
  };

  return (
    <div className="space-y-4">
      <SectionHeading>Current plan</SectionHeading>

      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="relative px-6 pt-6 pb-8 bg-linear-to-br from-primary/10 via-primary/5 to-background">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold">{plan.name}</h2>
                <StatusBadge status={status} />
              </div>
              <p className="text-sm text-muted-foreground">
                {plan.description}
              </p>
              {daysLeft !== null && daysLeft >= 0 && (
                <div className="flex items-center gap-1.5 text-sm">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {isTrialing
                      ? `Trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
                      : `Renews in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`}
                  </span>
                </div>
              )}
            </div>

            {plan.monthlyPriceNGN > 0 && !storeName && (
              <div className="text-right shrink-0">
                <p className="text-3xl font-bold">
                  ₦{priceForCycle(plan, billingCycle).toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {billingCycle === "monthly"
                    ? "per month"
                    : `per ${BILLING_CYCLES[billingCycle].label.toLowerCase()}`}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t grid grid-cols-2 sm:grid-cols-3 gap-4">
          <DetailItem
            icon={<CreditCard className="h-4 w-4" />}
            label="Billing cycle"
            value={BILLING_CYCLES[billingCycle].label}
          />
          <DetailItem
            icon={<Clock className="h-4 w-4" />}
            label={isTrialing ? "Trial ends" : "Next renewal"}
            value={formattedEnd(endDate)}
          />
          <DetailItem
            icon={<RefreshCw className="h-4 w-4" />}
            label="Status"
            value={
              status === "past_due"
                ? "Past due"
                : status.charAt(0).toUpperCase() + status.slice(1)
            }
          />
          <DetailItem
            icon={<Users className="h-4 w-4" />}
            label="Team members"
            value={plan.features.maxTeamMembers.toLocaleString()}
          />
          <DetailItem
            icon={<Store className="h-4 w-4" />}
            label="Stores"
            value={plan.features.maxStores.toLocaleString()}
          />
          <DetailItem
            icon={<Zap className="h-4 w-4" />}
            label="Credits per month"
            value={plan.monthlyCredits.toLocaleString()}
          />
        </div>

        {selfServePaystack && (autoRenewOn || autoRenewAvailable) && (
          <AutoRenewRow
            on={autoRenewOn}
            isPastDue={isPastDue}
            cardOnFile={autoRenewCardOnFile}
            periodEnd={formattedEnd(currentPeriodEnd)}
          />
        )}

        <div className="px-6 py-4 border-t bg-muted/20 flex items-center gap-3 flex-wrap">
          {/* A failed renewal is paid off by hand: paying replaces the
              stuck Paystack subscription, and auto-renew carries on. */}
          {isPastDue && !isCustom && !storeName && (
            <Button
              size="sm"
              variant="destructive"
              onClick={onRenew}
              isLoading={isRenewing}
              disabled={isRenewing}
            >
              Pay now
            </Button>
          )}

          {isExpired && (
            <Button size="sm" onClick={onChangePlan}>
              Resubscribe
            </Button>
          )}

          {isTrialing && !isCustom && (
            <Button size="sm" onClick={onChangePlan} className="gap-1.5">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Upgrade now
            </Button>
          )}

          {!isTrialing && !isExpired && !isCustom && !storeName && (
            <Button
              size="sm"
              variant="outline"
              onClick={onChangePlan}
              className="gap-1.5"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Change plan
            </Button>
          )}

          {!isTrialing &&
            !isExpired &&
            !isPastDue &&
            !isCustom &&
            !storeName &&
            !renewsByItself && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={onRenew}
                isLoading={isRenewing}
                disabled={isRenewing}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Renew now
              </Button>
            )}

          {isCustom && !isPastDue && (
            <p className="text-xs text-muted-foreground">
              You are on a custom enterprise plan. Contact us to make changes.
            </p>
          )}

          {storeName && (
            <p className="text-xs text-muted-foreground">
              Your plan is billed through {storeName}. To change it, cancel it
              or update your payment details, use {storeName} on the device you
              subscribed with.
            </p>
          )}
        </div>

        {isCustom && isPastDue && (
          <div className="px-6 py-4 border-t space-y-3">
            <p className="text-sm">
              Your Enterprise subscription is past due. Enterprise plans are
              billed manually — renew using the details below.
            </p>
            <EnterpriseBankDetails />
          </div>
        )}
      </div>
    </div>
  );
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <p className="text-xs">{label}</p>
      </div>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}

// ── Auto-renew ───────────────────────────────────────────────
function AutoRenewRow({
  on,
  isPastDue,
  cardOnFile,
  periodEnd,
}: {
  on: boolean;
  isPastDue: boolean;
  cardOnFile: boolean;
  periodEnd: string;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: live } = useAutoRenewStatus(session, axios, on);
  const turnOff = useTurnAutoRenewOff(session, axios);
  const turnOn = useTurnAutoRenewOn(session, axios);
  const manageLink = usePaystackManageLink(session, axios);
  const [confirmingOff, setConfirmingOff] = useState(false);

  const card = live?.on ? live.card : null;
  const cardName = card?.last4
    ? `${capitalise(card.brand ?? "Card")} •••• ${card.last4}`
    : "Your card";
  const nextCharge =
    live?.on && live.nextChargeAt && isValid(parseISO(live.nextChargeAt))
      ? format(parseISO(live.nextChargeAt), "MMM d, yyyy")
      : null;
  const amount =
    live?.on && live.amountNGN != null
      ? `₦${live.amountNGN.toLocaleString()}`
      : null;

  // Turn on reuses the card from an earlier card payment, so without one
  // there's nothing it can use yet.
  const canTurnOn = !isPastDue && cardOnFile;

  const description = !on
    ? canTurnOn || isPastDue
      ? "Off. You renew by hand when each period ends."
      : "Off. Pay by card once to turn this on."
    : isPastDue
      ? "Your last automatic payment didn't go through. Pay now to keep your plan; auto-renew carries on from there."
      : nextCharge && amount
        ? `${cardName} is charged ${amount} on ${nextCharge}.`
        : `${cardName} is charged when each period ends.`;

  // Opened before the request, so the browser doesn't treat it as a pop-up;
  // the link is fetched on click because it expires after 24 hours.
  const openCardPage = async () => {
    const tab = window.open("", "_blank");
    try {
      const link = await manageLink.mutateAsync();
      if (tab) tab.location.href = link;
      else window.location.href = link;
    } catch (err: unknown) {
      tab?.close();
      toast.error(
        err instanceof Error ? err.message : "Couldn't open the card page",
      );
    }
  };

  const run = async (
    action: { mutateAsync: () => Promise<unknown> },
    done: string,
  ) => {
    try {
      await action.mutateAsync();
      toast.success(done);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <div className="px-6 py-4 border-t flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <RefreshCw className="h-4 w-4" />
          <p className="text-xs">Auto-renew</p>
        </div>
        <p className="text-sm">{description}</p>
      </div>

      <div className="flex items-center gap-2">
        {on && !isPastDue && (
          <Button
            size="sm"
            variant="outline"
            onClick={openCardPage}
            isLoading={manageLink.isPending}
            disabled={manageLink.isPending}
          >
            Update card
          </Button>
        )}
        {on ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setConfirmingOff(true)}
            disabled={turnOff.isPending}
          >
            Turn off
          </Button>
        ) : (
          canTurnOn && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => run(turnOn, "Auto-renew is on")}
              isLoading={turnOn.isPending}
              disabled={turnOn.isPending}
            >
              Turn on
            </Button>
          )
        )}
      </div>

      <AlertDialog open={confirmingOff} onOpenChange={setConfirmingOff}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Turn off auto-renew?</AlertDialogTitle>
            <AlertDialogDescription>
              Your plan stays active until {periodEnd}. After that, renew it
              from this page to keep it running.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it on</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => run(turnOff, "Auto-renew is off")}
            >
              Turn off
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
