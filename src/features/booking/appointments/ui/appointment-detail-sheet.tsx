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
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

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
            )}

            {!!appointment.metadata?.addons?.length && (
              <div>
                <p className="text-muted-foreground mb-1">Add-ons requested</p>
                <div className="space-y-1 rounded-lg border p-3">
                  {appointment.metadata.addons.map((addon) => (
                    <div
                      key={addon.id}
                      className="flex items-center justify-between"
                    >
                      <span>{addon.name}</span>
                      <span>
                        {currencySymbol(addon.currency)}
                        {(addon.priceMinor / 100).toLocaleString()}
                      </span>
                    </div>
                  ))}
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

        <SheetFooter className="flex-col gap-2 px-4 py-4 border-t shrink-0">
          {(canConfirm || canComplete || canNoShow) && (
            <div className="flex flex-row flex-wrap justify-end gap-2">
              {canConfirm && (
                <Button onClick={() => act("confirmed")} disabled={isSubmitting}>
                  Confirm
                </Button>
              )}
              {canComplete && (
                <Button
                  variant="outline"
                  onClick={() => act("completed")}
                  disabled={isSubmitting}
                >
                  Mark completed
                </Button>
              )}
              {canNoShow && (
                <Button
                  variant="outline"
                  onClick={() => act("no_show")}
                  disabled={isSubmitting}
                >
                  Mark no-show
                </Button>
              )}
            </div>
          )}

          {(canConfirmDeposit || canCancel) && (
            <div className="flex flex-row flex-wrap justify-end gap-2">
              {canConfirmDeposit && (
                <Button
                  variant="outline"
                  onClick={confirmDeposit}
                  disabled={isConfirmingDeposit}
                >
                  Mark deposit received
                </Button>
              )}
              {canCancel && (
                <Button
                  variant="destructive"
                  onClick={() => setCancelDialogOpen(true)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              )}
            </div>
          )}
        </SheetFooter>
      </SheetContent>

      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this appointment?</AlertDialogTitle>
            <AlertDialogDescription>
              {appointment.guestName}&rsquo;s appointment on{" "}
              {formatDateTime(appointment.startAt)} will be cancelled and the
              slot released. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep appointment</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
              onClick={() => {
                setCancelDialogOpen(false);
                act("cancelled", cancelReason || undefined);
              }}
            >
              Yes, cancel it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
