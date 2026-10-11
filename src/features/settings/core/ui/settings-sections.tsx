/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { Lock } from "lucide-react";
import { settingsItems } from "../config/settings-items";
import { P } from "@/shared/ui/typography";
import { hasPermission } from "@/lib/auth/has-permission";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  planHasFeature,
  isSubscriptionUsable,
  FEATURE_MIN_PLAN,
  type PlanFeatureKey,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";

const ENTERPRISE_CONTACT_EMAIL = "billing@salescenta.com";

interface SettingItem {
  category: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  link: string;
  permissions?: readonly string[];
  planFeature?: PlanFeatureKey;
  locked?: boolean;
  requiredPlan?: PlanName;
}

function Sections({ title, items }: { title: string; items: SettingItem[] }) {
  return (
    <section>
      <P className="mb-4">{title}</P>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
        {items.map((item) => {
          const card = (
            <div
              className={`rounded-md transition-shadow h-full p-4 flex items-start gap-5 ${
                item.locked ? "cursor-pointer opacity-60" : "hover:bg-muted"
              }`}
            >
              <div className="flex flex-row items-center gap-4">
                <div className="text-primary bg-muted w-12 h-12 flex justify-center items-center rounded-full">
                  {item.icon}
                </div>
              </div>

              <div className="flex-1">
                <P className="font-bold text-primary dark:text-foreground flex items-center gap-2">
                  {item.title}
                  {item.locked && (
                    <Lock size={12} className="text-muted-foreground/50" />
                  )}
                </P>
                <P className="text-muted-foreground not-first:mt-0 text-sm">
                  {item.description}
                </P>
              </div>
            </div>
          );

          // Every remaining lock in this map is Enterprise-only (see
          // plan-features.map.ts) — Enterprise is deliberately excluded
          // from /billing/plans, so a locked settings item can't send a
          // merchant there; it's not a self-serve upgrade. Point at the
          // same billing contact used for the sidebar's locked items.
          return item.locked ? (
            <Tooltip key={item.link}>
              <TooltipTrigger asChild>
                <a href={`mailto:${ENTERPRISE_CONTACT_EMAIL}`}>{card}</a>
              </TooltipTrigger>
              <TooltipContent side="top">
                {`Enterprise plan — contact ${ENTERPRISE_CONTACT_EMAIL} to enable`}
              </TooltipContent>
            </Tooltip>
          ) : (
            <Link key={item.link} href={item.link}>
              {card}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function SettingsSection() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: subscription } = useGetMySubscription(session, axios);

  const planName =
    subscription?.status === "trialing"
      ? "Pro"
      : (subscription?.plan.name ?? "Free");

  const { permissions: userPermissions } = useAuthPermissions();
  const { bookingsEnabled } = useBookingsEnabled();

  const visibleSettingsItems = useMemo(() => {
    const subscriptionUsable = isSubscriptionUsable(subscription);
    // Same signal the sidebar uses, off the subscription this component
    // already loads. Undefined counts as "show" so nothing disappears
    // while the call is in flight.
    const hasProducts = subscription?.hasProducts !== false;

    return settingsItems
      .filter((item) => hasPermission(userPermissions, item.permissions))
      .filter((item) => hasProducts || !item.stockDependent)
      .filter((item) => bookingsEnabled || !item.bookingsOnly)
      .map((item) => {
        if (!item.planFeature) return item;

        const planOk = subscriptionUsable
          ? planHasFeature(planName, item.planFeature)
          : false;

        if (planOk) return item;

        return {
          ...item,
          locked: true,
          requiredPlan: FEATURE_MIN_PLAN[item.planFeature],
        };
      });
  }, [userPermissions, planName, subscription, bookingsEnabled]);

  // A Map, not a plain object: category order is the order categories
  // first appear in settings-items, and a Map states that it preserves
  // insertion order rather than leaving it to object-key semantics.
  // Permission filtering can empty a category entirely — a merchant
  // without developer permissions simply has no Developer section —
  // so categories are derived from what survived the filter, never
  // from a hardcoded list that could render an empty heading.
  const grouped = useMemo(() => {
    const map = new Map<string, SettingItem[]>();
    for (const item of visibleSettingsItems) {
      const bucket = map.get(item.category);
      if (bucket) bucket.push(item);
      else map.set(item.category, [item]);
    }
    return [...map.entries()];
  }, [visibleSettingsItems]);

  return (
    <div className="space-y-10">
      {grouped.map(([category, items]) => (
        <Sections key={category} title={category} items={items} />
      ))}
    </div>
  );
}
