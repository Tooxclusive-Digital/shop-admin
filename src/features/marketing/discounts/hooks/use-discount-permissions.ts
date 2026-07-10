import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function useDiscountPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "discounts.read",
    canCreate: "discounts.create",
    canUpdate: "discounts.update",
    canDelete: "discounts.delete",
  } as const);
}
