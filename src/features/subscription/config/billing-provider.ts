import type { CompanySubscription } from "../types/subscriptions.types";

// Mirrors the backend guard: a live store subscription can't also be paid through Paystack.
export function appStoreBillingName(
  subscription:
    | Pick<CompanySubscription, "billingProvider" | "status">
    | null
    | undefined,
): string | null {
  if (!subscription || subscription.billingProvider === "paystack") return null;
  if (subscription.status !== "active" && subscription.status !== "past_due") {
    return null;
  }
  return subscription.billingProvider === "apple"
    ? "the App Store"
    : "Google Play";
}
