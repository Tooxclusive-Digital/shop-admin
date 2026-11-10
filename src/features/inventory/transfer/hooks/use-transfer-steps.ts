/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useInventoryPermissions } from "../../hooks/use-inventory-permissions";
import type { TransferDetail, TransferListItem } from "../types/transfer.type";

export type TransferStep =
  | "accept"
  | "decline"
  | "cancel"
  | "dispatch"
  | "receive"
  | "resolve"
  | "recall";

const DONE: Record<TransferStep, string> = {
  accept: "Request accepted",
  decline: "Request declined",
  cancel: "Transfer cancelled",
  dispatch: "Transfer dispatched",
  receive: "Receipt recorded",
  resolve: "Shortfall settled",
  recall: "Transfer recalled",
};

/** The backend's message, as one line per problem. */
export function stepError(err: any) {
  const data = err?.response?.data;
  const msg = data?.error?.message ?? data?.message ?? "Something went wrong.";
  return Array.isArray(msg) ? msg.join(" | ") : String(msg);
}

/**
 * Runs one of a transfer's steps (POST /inventory/transfers/:id/<step>)
 * and refreshes everything inventory shows. Throws the backend's message
 * for the caller to show; a toast says when it worked.
 */
export function useRunTransferStep() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();

  return async (transferId: string, step: TransferStep, body: object = {}) => {
    try {
      const res = await axios.post(
        `/api/inventory/transfers/${transferId}/${step}`,
        body,
      );
      toast.success(DONE[step]);
      await queryClient.invalidateQueries({ queryKey: ["inventory"] });
      return res.data?.data as TransferDetail;
    } catch (err) {
      throw new Error(stepError(err));
    }
  };
}

/** Still expected on a receipt: what was sent, less what's in, settled, or
 *  reported damaged and not yet settled. As the backend works it out. */
export function stillExpected(
  line: TransferDetail["items"][number],
  stockOut: boolean,
) {
  const sent = stockOut ? (line.quantityDispatched ?? 0) : line.quantity;
  const received = line.quantityReceived ?? 0;
  const settled = (line.quantityWrittenOff ?? 0) + (line.quantityReturned ?? 0);
  const openDamaged = Math.max(0, (line.quantityDamaged ?? 0) - settled);
  return Math.max(0, sent - received - settled - openDamaged);
}

/** What a manager can still write off or return on a line. */
export function shortfallOf(line: TransferDetail["items"][number]) {
  return (
    line.quantityShortfall ??
    Math.max(
      0,
      (line.quantityDispatched ?? 0) -
        (line.quantityReceived ?? 0) -
        (line.quantityWrittenOff ?? 0) -
        (line.quantityReturned ?? 0),
    )
  );
}

/**
 * Which steps this person can take on a transfer: their role's permission,
 * and working at that end (owners and managers work everywhere). The
 * backend checks the same; this only decides which buttons to show.
 */
export function useTransferAbilities(
  transfer:
    | Pick<
        TransferListItem,
        "status" | "fromLocationId" | "toLocationId" | "requestedBy"
      >
    | null
    | undefined,
) {
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const perms = useInventoryPermissions(permissions);
  const { allLocations, storeLocations } = useStoreScope();

  const none = {
    accept: false,
    decline: false,
    cancel: false,
    edit: false,
    dispatch: false,
    sendAndReceive: false,
    receive: false,
    settle: false,
    recall: false,
  };
  if (!transfer) return none;

  const worksAt = (id: string) =>
    allLocations || storeLocations.some((l) => l.id === id);
  const atOrigin = worksAt(transfer.fromLocationId);
  const atDestination = worksAt(transfer.toLocationId);
  const me = (session?.user as any)?.id ?? null;
  const ownRequest =
    transfer.status === "requested" && !!me && transfer.requestedBy === me;
  const s = transfer.status;

  return {
    accept: s === "requested" && perms.canDispatchTransfer && atOrigin,
    decline: s === "requested" && perms.canDispatchTransfer && atOrigin,
    cancel:
      (s === "requested" &&
        (ownRequest || (perms.canDispatchTransfer && atOrigin))) ||
      (s === "pending" &&
        (perms.canCreateTransfer || perms.canDispatchTransfer) &&
        atOrigin),
    edit:
      (s === "requested" &&
        (ownRequest || (perms.canDispatchTransfer && atOrigin))) ||
      (s === "pending" &&
        (perms.canCreateTransfer || perms.canDispatchTransfer) &&
        atOrigin),
    dispatch: s === "pending" && perms.canDispatchTransfer && atOrigin,
    sendAndReceive:
      s === "pending" &&
      allLocations &&
      perms.canDispatchTransfer &&
      perms.canReceiveTransfer,
    receive:
      (s === "in_transit" || s === "partially_received") &&
      perms.canReceiveTransfer &&
      atDestination,
    // Once something has been received: before that, a transfer that
    // isn't going ahead is recalled instead.
    settle:
      s === "partially_received" &&
      perms.canResolveTransfer &&
      (atOrigin || atDestination),
    recall:
      s === "in_transit" &&
      perms.canResolveTransfer &&
      (atOrigin || atDestination),
  };
}
