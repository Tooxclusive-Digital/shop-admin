/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { Lock } from "lucide-react";
import { settingsItems } from "../config/settings-items";
import { P } from "@/shared/ui/typography";
import { hasPermission } from "@/lib/auth/has-permission";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  describeRequiredPlan,
  planHasFeature,
  isSubscriptionUsable,
  FEATURE_MIN_PLAN,
  type PlanFeatureKey,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";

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
                item.locked
                  ? "cursor-pointer opacity-60"
                  : "hover:bg-muted"
              }`}
            >
              <div className="flex flex-row items-center gap-4">
                <div className="text-primary bg-muted w-12 h-12 flex justify-center items-center rounded-full">
                  {item.icon}
                </div>
              </div>

              <div className="flex-1">
                <P className="font-bold text-primary flex items-center gap-2">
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

          const href = item.locked
            ? `/billing/plans${item.requiredPlan ? `?required=${item.requiredPlan}` : ""}`
            : item.link;

          return item.locked ? (
            <Tooltip key={item.link}>
              <TooltipTrigger asChild>
                <Link href={href}>{card}</Link>
              </TooltipTrigger>
              <TooltipContent side="top">
                {`Requires the ${describeRequiredPlan(item.requiredPlan as PlanName)}`}
              </TooltipContent>
            </Tooltip>
          ) : (
            <Link key={item.link} href={href}>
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

  const userPermissions = useMemo(
    () =>
      (session as any)?.user?.permissions ??
      (session as any)?.permissions ??
      [],
    [session],
  );

  const visibleSettingsItems = useMemo(() => {
    const subscriptionUsable = isSubscriptionUsable(subscription);
    return settingsItems
      .filter((item) => hasPermission(userPermissions, item.permissions))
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
  }, [userPermissions, planName, subscription]);

  const grouped = useMemo(
    () =>
      visibleSettingsItems.reduce<Record<string, SettingItem[]>>(
        (acc, item) => {
          if (!acc[item.category]) acc[item.category] = [];
          acc[item.category].push(item);
          return acc;
        },
        {},
      ),
    [visibleSettingsItems],
  );

  return (
    <div className="space-y-10">
      {Object.entries(grouped).map(([category, items]) => (
        <Sections key={category} title={category} items={items} />
      ))}
    </div>
  );
}
