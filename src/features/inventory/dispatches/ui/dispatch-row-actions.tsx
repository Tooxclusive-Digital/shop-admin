/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { Loader2, MoreVertical, PackageCheck } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  useConfirmDispatch,
  type DispatchListItem,
} from "../hooks/use-dispatches";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { ConfirmDispatchSheet } from "./confirm-dispatch-sheet";
import { toast } from "sonner";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "@/features/orders/hooks/use-order-permissions";

export function DispatchRowActions({
  dispatch,
}: {
  dispatch: DispatchListItem;
}) {
  const axios = useAxiosAuth();
  const confirmMut = useConfirmDispatch(axios);
  const [open, setOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate, canManageFulfillment } = useOrderPermissions(permissions);

  if (dispatch.status !== "pending") return null;
  // Warehouse Staff fulfil by confirming dispatches, without orders.update.
  if (!canUpdate && !canManageFulfillment) return null;

  const error =
    (confirmMut.error as any)?.response?.data?.error?.message ??
    (confirmMut.error as Error)?.message ??
    null;

  return (
    <div className="flex items-center justify-end pr-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Dispatch actions"
            className="size-8 text-muted-foreground hover:text-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            {confirmMut.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MoreVertical className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-48"
          onClick={(e) => e.stopPropagation()}
        >
          <DropdownMenuItem
            disabled={confirmMut.isPending}
            onSelect={() => setOpen(true)}
          >
            <PackageCheck className="size-4" />
            Confirm dispatch
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDispatchSheet
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) confirmMut.reset();
        }}
        isLoading={confirmMut.isPending}
        error={error}
        onConfirm={() =>
          confirmMut.mutate(
            { orderId: dispatch.orderId, storeId: dispatch.storeId },
            {
              onSuccess: () => {
                setOpen(false);
                toast.success("Dispatch confirmed");
              },
              onError: (err: any) => {
                const message =
                  err?.response?.data?.error?.message ??
                  err?.message ??
                  "Failed to confirm dispatch";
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
    </div>
  );
}
