import { usePermissionCheck } from "@/lib/auth/use-permission-check";

export function useInventoryPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canRead: "inventory.read",
    canAdjust: ["inventory.items.update", "inventory.adjust"],

    canReadTransfers: "inventory.transfers.read",
    canCreateTransfer: "inventory.transfers.create",
    canRequestTransfer: "inventory.transfers.request",
    canDispatchTransfer: "inventory.transfers.dispatch",
    canReceiveTransfer: "inventory.transfers.receive",
    canResolveTransfer: "inventory.transfers.resolve",

    canReadLocations: "locations.read",
    canCreateLocation: "locations.create",
    canUpdateLocation: "locations.update",
    canDeleteLocation: "locations.delete",
    canAssignLocations: "inventory.locations.assign",
  } as const);
}
