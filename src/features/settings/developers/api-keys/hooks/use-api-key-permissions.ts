import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function useApiKeyPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "apikeys.read",
    canCreate: "apikeys.create",
    canRevoke: "apikeys.update",
  } as const);
}
