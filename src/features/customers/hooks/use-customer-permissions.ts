import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function useCustomerPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "customers.read",
    canUpdate: "customers.update",
    canAdjustCredit: "customers.credit.adjust",
  } as const);
}
