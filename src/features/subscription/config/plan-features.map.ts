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
  | "advancedShipping"
  | "analyticsBasic"
  | "analyticsDeep"
  | "apiAccess"
  | "barcodes"
  | "blogPosts"
  | "bookings"
  | "bundles"
  | "bulkActions"
  | "customDomain"
  | "customOrders"
  | "customerGroups"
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
  | "shippingIntegrations"
  | "shippingZones"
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

export const FEATURE_MIN_PLAN: Record<PlanFeatureKey, PlanName> = {
  // ── Free ──────────────────────────────────────────────────
  analyticsBasic: "Free",
  orders: "Free",
  // ── Starter ───────────────────────────────────────────────
  bookings: "Starter",
  customOrders: "Starter",

  emailCampaigns: "Starter",
  invoicing: "Pro",
  shippingZones: "Starter",
  subscriberManagement: "Starter",
  taxSettings: "Starter",
  // ── Growth ────────────────────────────────────────────────
  loyaltyProgram: "Growth",
  paymentLinks: "Growth",
  discountCodes: "Growth",
  seoGeneration: "Growth",
  analyticsDeep: "Growth",
  barcodes: "Growth",
  bundles: "Growth",
  bulkActions: "Growth",
  customerGroups: "Growth",
  facebookPixel: "Growth",
  googleAnalytics: "Growth",
  multiLocation: "Growth",
  pos: "Growth",
  productReviews: "Growth",
  revenueReports: "Growth",
  shippingIntegrations: "Growth",
  sms: "Growth",
  staffActivityLogs: "Growth",
  // ── Pro ───────────────────────────────────────────────────
  abandonedCarts: "Pro",
  advancedShipping: "Pro",
  apiAccess: "Pro",
  blogPosts: "Pro",
  customDomain: "Pro",
  webhooks: "Pro",
  zohoIntegration: "Pro",
  dispatch: "Pro",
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
  } | null,
): boolean {
  if (!subscription) return false;

  if (["active", "trialing"].includes(subscription.status)) return true;

  if (!subscription.currentPeriodEnd) return false;

  return (
    Date.now() - new Date(subscription.currentPeriodEnd).getTime() <=
    GRACE_PERIOD_MS
  );
}
