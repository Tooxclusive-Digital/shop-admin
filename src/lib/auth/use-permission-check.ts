import { useMemo } from "react";

/**
 * Generic replacement for one-off `use-*-permissions.ts` hooks.
 * Pass the raw permissions array plus a map of flag name -> permission key(s),
 * get back an object of `can*` booleans. A value can be a single permission
 * key or an array (all must be present, matching hasPermission's AND logic).
 *
 * const perms = usePermissionCheck(permissions, {
 *   canEdit: "inventory.adjustments.update",
 *   canManageTax: ["billing.taxes.read", "settings.manage_tax"],
 * });
 */
export function usePermissionCheck<
  T extends Record<string, string | readonly string[]>,
>(permissions: readonly string[], map: T): { [K in keyof T]: boolean } {
  return useMemo(() => {
    const permSet = new Set(permissions);
    const result = {} as { [K in keyof T]: boolean };

    for (const key in map) {
      const required = map[key];
      const keys = Array.isArray(required) ? required : [required];
      result[key] = (keys as string[]).every((k) => permSet.has(k));
    }

    return result;
  }, [permissions, map]);
}
