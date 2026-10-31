"use client";

import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import {
  filterMenu,
  isDivider,
  settingsMenu,
  type NavItem,
} from "../config/admin-nav.config";
import { useNavContext } from "./use-nav-context";

/**
 * The settings sidebar's rows for this person, and whether that answer
 * is final yet.
 *
 * Same filtering as the main nav (filterMenu: permissions, plan,
 * subscription), with one difference: a page the person has no
 * permission for is left out instead of shown disabled. The old
 * Settings page hid those too, and a column of greyed-out rows is all a
 * staff member without settings access would otherwise see.
 *
 * `ready` waits for permissions and the plan: until both are known the
 * list is provisional (Email has no permission check, so it would lead
 * an unfiltered list), and /settings must not pick a page from it.
 */
export function useSettingsMenu() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { permissions, isResolving } = useAuthPermissions();
  const { data: nav } = useNavContext(session, axios);
  const { bookingsEnabled } = useBookingsEnabled();

  const planName =
    nav?.plan.status === "trialing" ? "Pro" : (nav?.plan.name ?? "Free");

  const items = useMemo(() => {
    const forCompany = settingsMenu.filter(
      (item) => bookingsEnabled || item.link !== "/settings/bookings",
    );

    return filterMenu(
      forCompany,
      permissions,
      planName,
      nav
        ? {
            status: nav.plan.status ?? "",
            currentPeriodEnd: nav.plan.currentPeriodEnd,
            trialEndsAt: nav.plan.trialEndsAt,
          }
        : null,
    ).filter(
      (item): item is NavItem =>
        !isDivider(item) && item.lockReason !== "permission",
    );
  }, [bookingsEnabled, permissions, planName, nav]);

  return { items, ready: !isResolving && !!nav };
}
