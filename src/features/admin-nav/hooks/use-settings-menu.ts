"use client";

import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { AGENT_PATH } from "@/features/agent/agent-paths";
import { useAgentSettings } from "@/features/agent/hooks/use-agent-settings";
import {
  filterMenu,
  isDivider,
  settingsMenu,
  type MenuItem,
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
 * Groups lose the pages inside them the same way, disappear when nothing
 * is left, and collapse to that page's own row (its own title and icon)
 * when one page is left — Developer is only Integrations below
 * Enterprise, since API & webhooks is dropped for every other plan.
 *
 * Temi's row reads as the name the merchant gave the agent.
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
  const { activeStoreId } = useStoreScope();
  // Only owners and managers may read the agent, and only they see its row.
  const { data: agent } = useAgentSettings(
    activeStoreId ?? undefined,
    permissions.includes("stores.update"),
  );
  const agentName = agent?.name;

  const planName =
    nav?.plan.status === "trialing" ? "Pro" : (nav?.plan.name ?? "Free");

  const items = useMemo(() => {
    const forCompany = settingsMenu.filter(
      (item) => bookingsEnabled || item.link !== "/settings/bookings",
    );

    const filtered = filterMenu(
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
    );

    return withoutForbidden(filtered)
      .filter((item): item is NavItem => !isDivider(item))
      .map((item) =>
        item.subItems?.length === 1 ? (item.subItems[0] as NavItem) : item,
      )
      .map((item) =>
        item.link === AGENT_PATH && agentName
          ? { ...item, title: agentName }
          : item,
      );
  }, [bookingsEnabled, permissions, planName, nav, agentName]);

  return { items, ready: !isResolving && !!nav };
}

/** Drops rows (and rows inside groups) the person has no permission for,
 *  and any group left empty by that. */
function withoutForbidden(items: MenuItem[]): MenuItem[] {
  return items.flatMap((item) => {
    if (isDivider(item)) return [];
    if (item.lockReason === "permission") return [];
    if (!item.subItems) return [item];
    const subItems = withoutForbidden([...item.subItems]);
    return subItems.length ? [{ ...item, subItems }] : [];
  });
}

/** The first page this person can open, inside groups too: where
 *  /settings lands on a computer. */
export function firstSettingsLink(items: readonly NavItem[]): string | null {
  for (const item of items) {
    if (item.locked) continue;
    if (item.link) return item.link;
    const inner = firstSettingsLink(
      (item.subItems ?? []).filter((s): s is NavItem => !isDivider(s)),
    );
    if (inner) return inner;
  }
  return null;
}
