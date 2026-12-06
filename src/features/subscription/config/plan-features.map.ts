// features/subscriptions/config/plan-features.map.ts
import { ENTERPRISE_PLAN_NAME } from "./plan-tier";
export type PlanName =
  | "Free"
  | "Starter"
  | "Growth"
  | "Pro"
  | typeof ENTERPRISE_PLAN_NAME;

export type PlanFeatureKey =
  | "abandonedCarts"
  | "analyticsBasic"
  | "analyticsDeep"
  | "barcodes"
  | "blogPosts"
  | "bookings"
  | "bundles"
  | "bulkActions"
  | "customDomain"
  | "customOrders"
  | "customerGroups"
  | "deliveries"
  | "dispatch"
  | "discountCodes"
  | "seoGeneration"
  | "emailCampaigns"
  | "facebookPixel"
  | "googleAnalytics"
  | "invoicing"
  | "multiLocation"
  | "pos"
  | "productReviews"
  | "revenueReports"
  | "comprehensiveReports"
  | "sms"
  | "staffActivityLogs"
  | "subscriberManagement"
  | "taxSettings"
  | "webhooks"
  | "zohoIntegration"
  | "loyaltyProgram"
  | "paymentLinks"
  | "orders";

const PLAN_RANK: Record<PlanName, number> = {
  Free: 0,
  Starter: 1,
  Growth: 2,
  Pro: 3,
  [ENTERPRISE_PLAN_NAME]: 99,
};

// Self-serve tiers (Starter/Growth/Pro) are differentiated by quota, not
// features — nearly everything ships to every self-serve tier. Only the
// handful of genuinely negotiated/infrastructure items below are reserved
// for Enterprise.
export const FEATURE_MIN_PLAN: Record<PlanFeatureKey, PlanName> = {
  analyticsBasic: "Starter",
  orders: "Starter",
  bookings: "Starter",
  customOrders: "Starter",
  emailCampaigns: "Starter",
  invoicing: "Starter",
  subscriberManagement: "Starter",
  taxSettings: "Starter",
  loyaltyProgram: "Starter",
  paymentLinks: "Starter",
  discountCodes: "Starter",
  seoGeneration: "Starter",
  analyticsDeep: "Starter",
  barcodes: "Starter",
  bundles: "Starter",
  bulkActions: "Starter",
  customerGroups: "Starter",
  facebookPixel: "Starter",
  googleAnalytics: "Starter",
  pos: "Starter",
  productReviews: "Starter",
  revenueReports: "Starter",
  // The reports hub itself: receivables, tax and payment reconciliation
  // are desk work for a finance team. Distinct from revenueReports,
  // which still gates the individual report pages at Starter so the
  // finance three stay reachable from the Expenses tab.
  comprehensiveReports: "Enterprise",
  sms: "Starter",
  abandonedCarts: "Starter",
  blogPosts: "Starter",
  // multiLocation is multiple warehouses within ONE store (see
  // inventory_locations.storeId on the backend — a location always
  // belongs to exactly one store), not multiple storefronts. Doesn't
  // assume a dedicated staff role the way dispatch does, so it stays
  // Starter+ like most features rather than sitting with the genuine
  // Enterprise-only group.
  multiLocation: "Starter",
  // Deliveries by the store's own riders. Works without Dispatches (an
  // order fulfilled is packed), so a shop with a rider or two gets it from
  // Growth; the owner can deliver too.
  deliveries: "Growth",
  // ── Enterprise-only ─────────────────────────────────────────
  // These assume staff/scale a self-serve merchant doesn't have: dispatch
  // splits order-taking from a warehouse-handler role, staffActivityLogs
  // is an audit trail for staff you don't have yet on a solo/small team.
  dispatch: ENTERPRISE_PLAN_NAME,
  staffActivityLogs: ENTERPRISE_PLAN_NAME,
  customDomain: ENTERPRISE_PLAN_NAME,
  webhooks: ENTERPRISE_PLAN_NAME,
  zohoIntegration: ENTERPRISE_PLAN_NAME,
};

export function planHasFeature(
  planName: string,
  feature: PlanFeatureKey,
): boolean {
  const userRank = PLAN_RANK[planName as PlanName] ?? 0;
  const requiredRank = PLAN_RANK[FEATURE_MIN_PLAN[feature]];
  return userRank >= requiredRank;
}

// "Growth" -> "Growth plan or higher"; the top tier has nothing above it,
// so it reads as just "Enterprise plan".
export function describeRequiredPlan(planName: PlanName): string {
  const isTopTier = planName === ENTERPRISE_PLAN_NAME;
  return isTopTier ? `${planName} plan` : `${planName} plan or higher`;
}

// ── Subscription status/grace-period gate ────────────────────
// Mirrors the backend PlanGuard's grace window (see plan.guard.ts).
// Kept as a single source of truth so nav, page gates, and any
// future check all agree on what "usable" means.
const GRACE_PERIOD_MS = 8 * 24 * 60 * 60 * 1000;

export function isSubscriptionUsable(
  subscription?: {
    status: string;
    currentPeriodEnd: string | null;
    // Only ever set while trialing — the backend clears it to null on
    // real activation. Distinguishes "lapsed paid subscription" (gets a
    // grace window before lockout) from "trial ran out and was never
    // converted" (no payment to catch up on — lock out immediately).
    trialEndsAt?: string | null;
  } | null,
): boolean {
  if (!subscription) return false;

  if (["active", "trialing"].includes(subscription.status)) return true;

  if (!subscription.currentPeriodEnd) return false;

  if (subscription.trialEndsAt) return false;

  return (
    Date.now() - new Date(subscription.currentPeriodEnd).getTime() <=
    GRACE_PERIOD_MS
  );
}
