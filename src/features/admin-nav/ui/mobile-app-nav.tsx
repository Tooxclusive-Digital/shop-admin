"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils"; // adjust if your cn path differs
import { Badge } from "@/shared/ui/badge";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useOrdersTotalCount } from "@/features/orders/hooks/use-orders-total-count";
import { useListLocation } from "@/features/location-access/list-location-filter";
import {
  PiFileText,
  PiPackage,
  PiShoppingCartSimple,
  PiSquaresFour,
  PiUsers,
} from "react-icons/pi";
import { MobileMoreNav } from "./mobile-more-nav";

type BottomTab = {
  key: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number | null;
  isActive?: (pathname: string) => boolean;
};

const isLinkOrDescendant = (pathname: string, link?: string | null) =>
  !!link && (pathname === link || pathname.startsWith(link + "/"));

export function MobileAppNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  // badges
  // At the location the orders list opens on, like the sidebar's.
  const { locationId: listLocationId } = useListLocation();
  const { data: ordersCount = 0 } = useOrdersTotalCount(
    session,
    axios,
    activeStoreId,
    true,
    listLocationId,
  );
  // This tab is labelled "Orders" and links straight to /sales/orders,
  // so it badges orders only — summing quotes in made the number
  // disagree with the screen it opens.
  const ordersBadge = ordersCount > 0 ? ordersCount : null;

  // Choose your “app style” primary tabs (keep it 4–5 max)
  const tabs: BottomTab[] = [
    {
      key: "dashboard",
      label: "Home",
      href: "/dashboard",
      icon: <PiSquaresFour className="size-[22px]" />,
      isActive: (p) => isLinkOrDescendant(p, "/dashboard"),
    },
    {
      key: "sales",
      label: "Orders",
      href: "/sales/orders",
      icon: <PiShoppingCartSimple className="size-[22px]" />,
      badge: ordersBadge,
      isActive: (p) => isLinkOrDescendant(p, "/sales/orders"),
    },
    {
      key: "products",
      label: "Products",
      href: "/products",
      icon: <PiPackage className="size-[22px]" />,
      isActive: (p) => isLinkOrDescendant(p, "/products"),
    },
    {
      key: "quotes",
      label: "Quotes",
      href: "/sales/rfqs",
      icon: <PiFileText className="size-[22px]" />,
      isActive: (p) => isLinkOrDescendant(p, "/sales/rfqs"),
    },
    {
      key: "customers",
      label: "Customers",
      href: "/customers",
      icon: <PiUsers className="size-[22px]" />,
      isActive: (p) => isLinkOrDescendant(p, "/customers"),
    },
  ];

  return (
    <>
      {/* Bottom bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t bg-card py-1">
        <div className="grid grid-cols-6 items-center">
          {tabs.map((t) => {
            const active = t.isActive
              ? t.isActive(pathname)
              : isLinkOrDescendant(pathname, t.href);
            return (
              <Link
                key={t.key}
                href={t.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 py-2 text-[11px]",
                  active
                    ? "text-foreground font-semibold"
                    : "text-muted-foreground font-medium",
                )}
              >
                <div className={cn("relative", active && "text-coral")}>
                  {t.icon}
                  {t.badge ? (
                    <span className="absolute -top-2 -right-3">
                      <Badge variant="count" className="px-2">
                        {t.badge}
                      </Badge>
                    </span>
                  ) : null}
                </div>
                <span className="leading-none">{t.label}</span>
              </Link>
            );
          })}

          {/* More — computes its own menu via useAdminNavMenu, the same
              source of truth the desktop sidebar uses. */}
          <MobileMoreNav />
        </div>
      </nav>

      {/* Spacer so content doesn’t hide behind bottom bar */}
      <div className="md:hidden h-16" />
    </>
  );
}
