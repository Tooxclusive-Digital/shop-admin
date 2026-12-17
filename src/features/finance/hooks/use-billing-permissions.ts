import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function useBillingPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canReadInvoices: "billing.invoices.read",
    canCreateInvoices: "billing.invoices.create",
    canUpdateDraft: "billing.invoices.updateDraft",
    canIssue: "billing.invoices.issue",
    canVoid: "billing.invoices.void",

    canReadPayments: "billing.payments.read",
    canRecordPayment: "billing.payments.create",
    canConfirmPayment: "billing.payments.confirm",
    canRefundPayment: "billing.payments.refund",

    canReadTaxes: "billing.taxes.read",
    canCreateTax: "billing.taxes.create",
    canUpdateTax: "billing.taxes.update",
    canDeleteTax: "billing.taxes.delete",
  } as const);
}
