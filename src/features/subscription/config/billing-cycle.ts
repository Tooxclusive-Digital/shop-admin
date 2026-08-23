import type { BillingCycle, SubscriptionPlan } from "../types/subscriptions.types";

export const BILLING_CYCLES: Record<
  BillingCycle,
  { months: number; priceKey: keyof SubscriptionPlan; label: string }
> = {
  monthly: { months: 1, priceKey: "monthlyPriceNGN", label: "Monthly" },
  quarterly: { months: 3, priceKey: "quarterlyPriceNGN", label: "Quarterly" },
  semiannual: {
    months: 6,
    priceKey: "semiannualPriceNGN",
    label: "Every 6 months",
  },
  annual: { months: 12, priceKey: "annualPriceNGN", label: "Annual" },
};

export const BILLING_CYCLE_ORDER: BillingCycle[] = [
  "monthly",
  "quarterly",
  "semiannual",
  "annual",
];

/** Total price for one billing period, in NGN (major units). */
export function priceForCycle(plan: SubscriptionPlan, cycle: BillingCycle): number {
  return Number(plan[BILLING_CYCLES[cycle].priceKey] ?? 0);
}

/** Effective per-month rate at a given cycle — what makes longer commitments visibly cheaper. */
export function effectiveMonthlyRate(
  plan: SubscriptionPlan,
  cycle: BillingCycle,
): number {
  const total = priceForCycle(plan, cycle);
  return Math.round(total / BILLING_CYCLES[cycle].months);
}

/** % saved vs. paying monthly for the same number of months, for the savings badge. */
export function savingsPercent(plan: SubscriptionPlan, cycle: BillingCycle): number {
  if (cycle === "monthly") return 0;
  const months = BILLING_CYCLES[cycle].months;
  const monthlyTotal = plan.monthlyPriceNGN * months;
  const cycleTotal = priceForCycle(plan, cycle);
  if (monthlyTotal <= 0 || cycleTotal <= 0) return 0;
  return Math.round(((monthlyTotal - cycleTotal) / monthlyTotal) * 100);
}
