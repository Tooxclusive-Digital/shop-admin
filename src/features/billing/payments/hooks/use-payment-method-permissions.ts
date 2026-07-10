import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function usePaymentMethodPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "payments.read",
    canWrite: "payments.write",
  } as const);
}
