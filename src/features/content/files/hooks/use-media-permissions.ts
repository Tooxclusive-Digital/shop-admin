import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function useMediaPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canUpload: "media.upload",
  } as const);
}
