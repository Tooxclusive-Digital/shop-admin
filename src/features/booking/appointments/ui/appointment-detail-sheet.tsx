"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/shared/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import {
  useUpdateAppointmentStatus,
  useUpdateAppointmentPaymentStatus,
} from "../hooks/use-appointments";
import type { Appointment } from "../types/appointment.type";
import { currencySymbol } from "@/features/booking/services/config/currency-options";
import { getPaymentStatusVariant } from "@/shared/lib/status-variants";

type Props = {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function AppointmentDetailSheet({ open, onClose, appointment }: Props) {
  const [cancelReason, setCancelReason] = useState("");
  const updateStatus = useUpdateAppointmentStatus(appointment?.id ?? "");
  const updatePaymentStatus = useUpdateAppointmentPaymentStatus(
    appointment?.id ?? "",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDeposit, setIsConfirmingDeposit] = useState(false);
  // Single shared confirmation dialog — every action below sets this
  // instead of acting immediately, rather than each button owning its
  // own AlertDialog + open-state pair.
  const [pendingAction, setPendingAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  if (!appointment) {
    return (
      <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
        <SheetContent className="w-full sm:max-w-[500px] bg-white" />
      </Sheet>
    );
  }

  const canConfirm = appointment.status === "pending";
  const canCancel = appointment.status === "pending" || appointment.status === "confirmed";
  const canComplete = appointment.status === "confirmed";
  const canNoShow = appointment.status === "confirmed";
  const canConfirmDeposit =
    !!appointment.depositMinor &&
    appointment.paymentStatus === "pending" &&
    appointment.status !== "cancelled";

  const confirmDeposit = async () => {
    setIsConfirmingDeposit(true);
    await updatePaymentStatus({ paymentStatus: "succeeded" });
    setIsConfirmingDeposit(false);
  };

  const act = async (
    status: "confirmed" | "cancelled" | "completed" | "no_show",
    reason?: string,
  ) => {
    setIsSubmitting(true);
    await updateStatus({ status, cancellationReason: reason });
    setIsSubmitting(false);
    setCancelReason("");
    if (status === "cancelled" || status === "completed" || status === "no_show") {
      onClose();
    }
  };

  const askConfirm = (opts: {
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  }) => setPendingAction(opts);

  const symbol = currencySymbol(appointment.currency);

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="flex flex-col h-full p-0 gap-0 w-full sm:max-w-[500px] bg-white">
        <SheetHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>{appointment.guestName}</SheetTitle>
          <SheetDescription>{formatDateTime(appointment.startAt)}</SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0 px-4 py-4">
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge>{appointment.status}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Email</span>
              <span>{appointment.guestEmail}</span>
            </div>

            {appointment.guestPhone && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Phone</span>
                <span>{appointment.guestPhone}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Party size</span>
              <span>{appointment.partySize}</span>
            </div>

            {appointment.priceMinor !== null && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Price</span>
                <span>
                  {symbol}
                  {(appointment.priceMinor / 100).toLocaleString()}
                </span>
              </div>
            )}

            {appointment.depositMinor && (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Deposit</span>
                  <span className="flex items-center gap-2">
                    {symbol}
                    {(appointment.depositMinor / 100).toLocaleString()} (
                    {appointment.depositPercent}%)
                    <Badge variant={getPaymentStatusVariant(appointment.paymentStatus)}>
                      {appointment.paymentStatus === "succeeded"
                        ? "Received"
                        : appointment.paymentStatus === "reversed"
                          ? "Reversed"
                          : "Pending"}
                    </Badge>
                  </span>
                </div>
                {canConfirmDeposit && (
                  <div className="flex justify-end mt-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        askConfirm({
                          title: "Mark deposit as received?",
                          description: `Confirm that ${symbol}${(
                            (appointment.depositMinor as number) / 100
                          ).toLocaleString()} has been received from ${appointment.guestName}.`,
                          confirmLabel: "Yes, mark received",
                          onConfirm: confirmDeposit,
                        })
                      }
                      disabled={isConfirmingDeposit}
                    >
                      Mark deposit received
                    </Button>
                  </div>
                )}
              </div>
            )}

            {!!appointment.metadata?.addons?.length && (
              <div>
                <p className="text-muted-foreground mb-1">Add-ons requested</p>
                <div className="space-y-1 rounded-lg border p-3">
                  {appointment.metadata.addons.map((addon) => {
                    const response = appointment.metadata?.addonResponses?.[addon.id];
                    return (
                      <div key={addon.id}>
                        <div className="flex items-center justify-between">
                          <span>{addon.name}</span>
                          <span>
                            {currencySymbol(addon.currency)}
                            {(addon.priceMinor / 100).toLocaleString()}
                          </span>
                        </div>
                        {response && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {response}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {appointment.customerNote && (
              <div>
                <p className="text-muted-foreground mb-1">Customer note</p>
                <p className="rounded-lg border p-3">{appointment.customerNote}</p>
              </div>
            )}

            {appointment.status === "cancelled" && appointment.cancellationReason && (
              <div>
                <p className="text-muted-foreground mb-1">Cancellation reason</p>
                <p className="rounded-lg border p-3">
                  {appointment.cancellationReason}
                </p>
              </div>
            )}

            {canCancel && (
              <div>
                <p className="text-muted-foreground mb-1">
                  Cancellation reason (optional, if cancelling)
                </p>
                <Textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={2}
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>
        </ScrollArea>

        <SheetFooter className="flex-row flex-wrap justify-end gap-2 px-4 py-4 border-t shrink-0">
          {canConfirm && (
            <Button
              onClick={() =>
                askConfirm({
                  title: "Confirm this appointment?",
                  description: `${appointment.guestName}'s appointment on ${formatDateTime(appointment.startAt)} will be confirmed.`,
                  confirmLabel: "Yes, confirm it",
                  onConfirm: () => act("confirmed"),
                })
              }
              disabled={isSubmitting}
            >
              Confirm
            </Button>
          )}
          {canComplete && (
            <Button
              variant="outline"
              onClick={() =>
                askConfirm({
                  title: "Mark this appointment completed?",
                  description: `${appointment.guestName}'s appointment will be marked as completed.`,
                  confirmLabel: "Yes, mark completed",
                  onConfirm: () => act("completed"),
                })
              }
              disabled={isSubmitting}
            >
              Mark completed
            </Button>
          )}
          {canNoShow && (
            <Button
              variant="outline"
              onClick={() =>
                askConfirm({
                  title: "Mark this appointment as no-show?",
                  description: `${appointment.guestName} will be marked as a no-show for this appointment.`,
                  confirmLabel: "Yes, mark no-show",
                  onConfirm: () => act("no_show"),
                })
              }
              disabled={isSubmitting}
            >
              Mark no-show
            </Button>
          )}
          {canCancel && (
            <Button
              variant="destructive"
              onClick={() =>
                askConfirm({
                  title: "Cancel this appointment?",
                  description: `${appointment.guestName}'s appointment on ${formatDateTime(appointment.startAt)} will be cancelled and the slot released. This cannot be undone.`,
                  confirmLabel: "Yes, cancel it",
                  destructive: true,
                  onConfirm: () => act("cancelled", cancelReason || undefined),
                })
              }
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          )}
        </SheetFooter>
      </SheetContent>

      <AlertDialog
        open={!!pendingAction}
        onOpenChange={(next) => !next && setPendingAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingAction?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction
              className={
                pendingAction?.destructive
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : undefined
              }
              onClick={() => {
                pendingAction?.onConfirm();
                setPendingAction(null);
              }}
            >
              {pendingAction?.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
