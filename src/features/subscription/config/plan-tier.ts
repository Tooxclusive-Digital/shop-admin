/**
 * Single source of truth for the enterprise/top-tier plan name.
 * If the plan is ever renamed (e.g. "Custom" → "Enterprise"),
 * update ENTERPRISE_PLAN_NAME here and nowhere else.
 */
export const ENTERPRISE_PLAN_NAME = "Enterprise" as const;

export function isEnterprisePlan(planName: string | null | undefined): boolean {
  return planName === ENTERPRISE_PLAN_NAME;
}

/**
 * Enterprise plans are billed manually — there's no Paystack self-checkout
 * for them. Mirrors the bank block already sent in the invoice/past-due
 * emails (backend: subscription-invoice.html.ts) so the client can pay
 * without waiting on another email.
 */
export const ENTERPRISE_BANK_DETAILS = {
  bank: "Guaranty Trust Bank",
  branch: "Allen Avenue Ikeja",
  accountName: "TOOXCLUSIVE NIGERIA LIMITED",
  accountNumber: "0156675553",
  tin: "17811613-0",
} as const;
