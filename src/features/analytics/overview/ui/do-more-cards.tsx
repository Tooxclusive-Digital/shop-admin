"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { cn } from "@/lib/utils";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useNavContext } from "@/features/admin-nav/hooks/use-nav-context";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { useFeatureDiscovery } from "../hooks/use-feature-discovery";
import { pickDiscoveryCards } from "../config/discovery-cards";

/** Beside the latest orders there is room for three. As the store tries a
 * feature its card goes, and the next takes its place. */
const BESIDE_ORDERS = 3;

/**
 * "Do more with SalesCenta": a card for each feature the store hasn't
 * tried yet, each opening that feature. It took the place of the blog
 * posts (Tips and updates) on web Home; the phone app keeps those.
 * Which cards show, and why: config/discovery-cards.ts.
 */
export function DoMoreCards({ besideOrders }: { besideOrders: boolean }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions, isResolving } = useAuthPermissions();
  const { data: nav } = useNavContext(session, axios);
  const { data: used } = useFeatureDiscovery(activeStoreId ?? null);

  const emailCampaigns = usePlanFeature("emailCampaigns");
  const discountCodes = usePlanFeature("discountCodes");
  const pos = usePlanFeature("pos");

  // Nothing until every answer is in, so cards don't appear and vanish.
  if (!used || !nav || !activeStoreId || isResolving) return null;

  const cards = pickDiscoveryCards({
    used,
    plugins: nav.plugins,
    plan: {
      emailCampaigns: emailCampaigns.hasAccess,
      discountCodes: discountCodes.hasAccess,
      pos: pos.hasAccess,
    },
    hasProducts: nav.capabilities?.hasProducts !== false,
    can: (permission) => permissions.includes(permission),
  });

  if (!cards.length) return null;

  const shown = besideOrders ? cards.slice(0, BESIDE_ORDERS) : cards;

  return (
    <section aria-labelledby="do-more">
      <h2 id="do-more" className="border-b pb-3 text-base font-semibold">
        Do more with SalesCenta
      </h2>
      <div
        className={cn(
          "mt-4 grid gap-4",
          !besideOrders && "sm:grid-cols-2 xl:grid-cols-3",
        )}
      >
        {shown.map((card) => (
          <Link
            key={card.key}
            href={card.href}
            data-snow-ledge="14"
            className="flex overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20"
          >
            <span className="relative block w-28 shrink-0 bg-muted">
              <Image
                src={card.image}
                alt=""
                fill
                className="object-cover"
                sizes="112px"
              />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1 px-4 py-3.5">
              <span className="text-sm leading-5 font-semibold text-foreground">
                {card.title}
              </span>
              {card.body && (
                <span className="text-[13px] leading-[18px] text-muted-foreground">
                  {card.body}
                </span>
              )}
              <span className="mt-1 text-[13px] font-semibold text-primary">
                {card.action}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
