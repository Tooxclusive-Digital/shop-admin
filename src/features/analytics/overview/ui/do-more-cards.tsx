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

type Width = "third" | "half" | "wide";

/**
 * How wide a card is on a large screen, so no row ends in a gap: rows
 * of three, a last row of two splits it, and a card left on its own goes
 * the full width. Four is two and two rather than three and one.
 */
function widthOf(index: number, count: number): Width {
  if (count === 1) return "wide";
  if (count === 2 || count === 4) return "half";
  const leftOver = count % 3;
  if (leftOver && index >= count - leftOver) {
    return leftOver === 2 ? "half" : "wide";
  }
  return "third";
}

const SPAN: Record<Width, string> = {
  third: "lg:col-span-2",
  half: "lg:col-span-3",
  wide: "lg:col-span-6",
};

const SIZES: Record<Width, string> = {
  third: "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  half: "(min-width: 640px) 50vw, 100vw",
  wide: "(min-width: 1024px) 40vw, 100vw",
};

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

  return (
    <section aria-labelledby="do-more" className="mt-20 space-y-3">
      <h3 id="do-more" className="text-base font-semibold text-foreground">
        Do more with SalesCenta
      </h3>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
        {cards.map((card, i) => {
          const width = widthOf(i, cards.length);
          const wide = width === "wide";
          // Two to a row below large screens: an odd card out goes wide.
          const lastOfOdd = cards.length % 2 === 1 && i === cards.length - 1;

          return (
            <Link
              key={card.key}
              href={card.href}
              className={cn(
                "flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20",
                SPAN[width],
                lastOfOdd && "sm:col-span-2",
                wide && "lg:flex-row",
              )}
            >
              {/* One photo height in every card, so a row of two is as
                  tall as a row of three; a wider card shows more of it. */}
              <div
                className={cn(
                  "relative h-[200px] w-full shrink-0 bg-muted",
                  wide && "lg:h-auto lg:min-h-[220px] lg:w-2/5",
                )}
              >
                <Image
                  src={card.image}
                  alt=""
                  fill
                  className="object-cover"
                  sizes={SIZES[width]}
                />
              </div>
              <div
                className={cn(
                  "flex flex-1 flex-col gap-1.5 p-4",
                  wide && "lg:justify-center lg:px-8 lg:py-7",
                )}
              >
                {card.label && (
                  <div className="text-xs text-muted-foreground">
                    {card.label}
                  </div>
                )}
                <div
                  className={cn(
                    "text-sm font-semibold text-foreground",
                    wide && "lg:text-lg",
                  )}
                >
                  {card.title}
                </div>
                {card.body && (
                  <p
                    className={cn(
                      "text-[13px] leading-[18px] text-muted-foreground",
                      wide && "lg:max-w-md lg:text-sm lg:leading-[21px]",
                    )}
                  >
                    {card.body}
                  </p>
                )}
                <span
                  className={cn(
                    "mt-1.5 text-[13px] font-semibold text-primary",
                    wide && "lg:text-sm",
                  )}
                >
                  {card.action}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
