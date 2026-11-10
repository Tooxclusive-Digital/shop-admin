"use client";

import { useState } from "react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "@/features/orders/hooks/use-order-permissions";
import { useConfirmDispatch } from "../hooks/use-dispatches";
import { ConfirmDispatchSheet } from "./confirm-dispatch-sheet";

type ErrorLike = {
  response?: { data?: { error?: { message?: string } } };
  message?: string;
};

const messageOf = (err: unknown) =>
  (err as ErrorLike)?.response?.data?.error?.message ??
  (err as ErrorLike)?.message ??
  null;

/**
 * Confirm dispatch: the sheet, the call and its toasts, opened from
 * whatever trigger the caller renders (a row's menu item, the dispatch
 * page's button). Renders nothing for a dispatch that isn't pending or
 * someone who can't confirm it.
 */
export function ConfirmDispatchControl({
  dispatch,
  children,
}: {
  dispatch: { orderId: string; storeId: string; status: string };
  children: (open: () => void, pending: boolean) => React.ReactNode;
}) {
  const axios = useAxiosAuth();
  const confirmMut = useConfirmDispatch(axios);
  const [open, setOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate, canManageFulfillment } = useOrderPermissions(permissions);

  if (dispatch.status !== "pending") return null;
  // Warehouse Staff fulfil by confirming dispatches, without orders.update.
  if (!canUpdate && !canManageFulfillment) return null;

  return (
    <>
      {children(() => setOpen(true), confirmMut.isPending)}
      <ConfirmDispatchSheet
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) confirmMut.reset();
        }}
        isLoading={confirmMut.isPending}
        error={confirmMut.error ? messageOf(confirmMut.error) : null}
        onConfirm={() =>
          confirmMut.mutate(
            { orderId: dispatch.orderId, storeId: dispatch.storeId },
            {
              onSuccess: () => {
                setOpen(false);
                toast.success("Dispatch confirmed");
              },
              onError: (err) => {
                const message = messageOf(err) ?? "Failed to confirm dispatch";
                if (message.includes(" | ")) {
                  toast.error("Not enough stock — see details in panel");
                  return;
                }
                toast.error(message);
              },
            },
          )
        }
      />
    </>
  );
}
