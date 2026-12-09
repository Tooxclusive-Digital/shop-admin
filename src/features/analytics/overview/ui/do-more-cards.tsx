"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useNavContext } from "@/features/admin-nav/hooks/use-nav-context";
import {
  useBookingsEnabled,
  usePlanFeature,
} from "@/features/subscription/hooks/use-plan-feature";
import { useFeatureDiscovery } from "../hooks/use-feature-discovery";
import { pickDiscoveryCards } from "../config/discovery-cards";

/**
 * "Do more with SalesCenta": a card for each feature the store hasn't
 * tried yet, each opening that feature. It took the place of the blog
 * posts (Tips and updates) on web Home; the phone app keeps those.
 * Which cards show, and why: config/discovery-cards.ts.
 */
export function DoMoreCards() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions, isResolving } = useAuthPermissions();
  const { data: nav } = useNavContext(session, axios);
  const { data: used } = useFeatureDiscovery(activeStoreId ?? null);
  // This store's switch, as the sidebar reads it; nav.bookingsEnabled is
  // "any store", which would hide the card at a shop beside a salon.
  const { bookingsEnabled, isLoading: bookingsLoading } = useBookingsEnabled();

  const emailCampaigns = usePlanFeature("emailCampaigns");
  const bookings = usePlanFeature("bookings");
  const pos = usePlanFeature("pos");

  // Nothing until every answer is in, so cards don't appear and vanish.
  if (!used || !nav || !activeStoreId || isResolving || bookingsLoading) {
    return null;
  }

  const cards = pickDiscoveryCards({
    used,
    bookingsEnabled,
    plugins: nav.plugins,
    plan: {
      emailCampaigns: emailCampaigns.hasAccess,
      bookings: bookings.hasAccess,
      pos: pos.hasAccess,
    },
    hasProducts: nav.capabilities?.hasProducts !== false,
    can: (permission) => permissions.includes(permission),
    storeId: activeStoreId,
  });

  if (!cards.length) return null;

  return (
    <section aria-labelledby="do-more" className="mt-20 space-y-3">
      <h3 id="do-more" className="text-base font-semibold text-foreground">
        Do more with SalesCenta
      </h3>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.key}
            href={card.href}
            className="flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20"
          >
            <div className="relative aspect-[16/10] w-full bg-muted">
              <Image
                src={card.image}
                alt=""
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              />
            </div>
            <div className="flex flex-1 flex-col gap-1.5 p-4">
              {card.label && (
                <div className="text-xs text-muted-foreground">
                  {card.label}
                </div>
              )}
              <div className="text-sm font-semibold text-foreground">
                {card.title}
              </div>
              {card.body && (
                <p className="text-[13px] leading-[18px] text-muted-foreground">
                  {card.body}
                </p>
              )}
              <span className="mt-1.5 text-[13px] font-semibold text-primary">
                {card.action}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
