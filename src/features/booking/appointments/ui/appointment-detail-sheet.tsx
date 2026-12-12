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
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { RescheduleAppointmentSheet } from "./reschedule-appointment-sheet";
import { Textarea } from "@/shared/ui/textarea";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import Link from "next/link";
import {
  useUpdateAppointmentStatus,
  useUpdateAppointmentPaymentStatus,
} from "../hooks/use-appointments";
import type { Appointment } from "../types/appointment.type";
import { currencySymbol } from "@/features/booking/services/config/currency-options";
import { getPaymentStatusVariant } from "@/shared/lib/status-variants";
import { Fact, FactList } from "@/shared/ui/fact-list";
import {
  Banknote,
  CalendarCheck,
  Mail,
  Phone,
  Users,
  Wallet,
} from "lucide-react";
import { CopyReviewLinkButton } from "@/features/products/reviews/ui/copy-review-link-button";

const DEPOSIT_METHODS = [
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "cash", label: "Cash" },
  { value: "card_manual", label: "Card" },
  { value: "other", label: "Other" },
] as const;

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
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const { activeStoreId } = useStoreScope();
  const updateStatus = useUpdateAppointmentStatus(appointment?.id ?? "");
  const updatePaymentStatus = useUpdateAppointmentPaymentStatus(
    appointment?.id ?? "",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDeposit, setIsConfirmingDeposit] = useState(false);
  // Separate from pendingAction below — recording a deposit needs its own
  // small form (method + reference), not just a yes/no confirmation.
  const [depositDialogOpen, setDepositDialogOpen] = useState(false);
  const [depositMethod, setDepositMethod] =
    useState<(typeof DEPOSIT_METHODS)[number]["value"]>("bank_transfer");
  const [depositReference, setDepositReference] = useState("");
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

  // A no-show where money was taken is not a confirm — it is a choice
  // between two different outcomes for that money, and the backend
  // refuses the transition without an answer. Its own dialog rather than
  // a third button bolted onto the shared confirm, which exists to ask
  // "are you sure" and means something else.
  const [noShowOpen, setNoShowOpen] = useState(false);
  const paidMinor =
    appointment?.paymentStatus === "succeeded"
      ? (appointment?.depositMinor ?? 0)
      : 0;
  const noShowNeedsRefundAnswer = paidMinor > 0;

  // What completing will record as collected. The appointment price is
  // the whole service; anything already paid is the deposit. Addons are
  // not counted here — they are order lines the backend knows about and
  // this is only the confirm copy, so the backend's own figure governs.
  const outstandingMinor = Math.max(
    (appointment?.priceMinor ?? 0) - paidMinor,
    0,
  );

  if (!appointment) {
    return (
      <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
        <SheetContent className="w-full sm:max-w-[500px] bg-card" />
      </Sheet>
    );
  }

  const isApprovalRequest =
    appointment.status === "pending" && appointment.requiresApproval;
  const canConfirm = appointment.status === "pending";
  // Same rule the backend enforces: a finished or cancelled appointment
  // has no time left to move.
  const canReschedule =
    appointment.status !== "cancelled" && appointment.status !== "completed";
  const canCancel =
    appointment.status === "pending" || appointment.status === "confirmed";
  const canComplete = appointment.status === "confirmed";
  const canNoShow = appointment.status === "confirmed";
  // Once it's done: the link for a review.
  const canAskForReview = appointment.status === "completed";
  const canConfirmDeposit =
    !!appointment.depositMinor &&
    appointment.paymentStatus === "pending" &&
    appointment.status !== "cancelled";

  const confirmDeposit = async () => {
    setIsConfirmingDeposit(true);
    await updatePaymentStatus({
      paymentStatus: "succeeded",
      method: depositMethod,
      reference: depositReference.trim() || undefined,
    });
    setIsConfirmingDeposit(false);
    setDepositDialogOpen(false);
    setDepositReference("");
    setDepositMethod("bank_transfer");
  };

  const act = async (
    status: "confirmed" | "cancelled" | "completed" | "no_show",
    reason?: string,
    depositRefunded?: boolean,
  ) => {
    setIsSubmitting(true);
    await updateStatus({
      status,
      cancellationReason: reason,
      depositRefunded,
    });
    setIsSubmitting(false);
    setCancelReason("");
    if (
      status === "cancelled" ||
      status === "completed" ||
      status === "no_show"
    ) {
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
      <SheetContent className="flex flex-col h-full p-0 gap-0 w-full sm:max-w-[500px] bg-card">
        <SheetHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>{appointment.guestName}</SheetTitle>
          <SheetDescription>
            {formatDateTime(appointment.startAt)}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0 px-4 py-4">
          <div className="space-y-4 text-sm">
            <FactList stacked>
              <Fact icon={CalendarCheck} label="Status">
                <Badge>
                  {isApprovalRequest ? "Awaiting approval" : appointment.status}
                </Badge>
              </Fact>
              <Fact icon={Users} label="Party size">
                {appointment.partySize}
              </Fact>
              <Fact icon={Mail} label="Email">
                {appointment.guestEmail}
              </Fact>
              {appointment.guestPhone && (
                <Fact icon={Phone} label="Phone">
                  {appointment.guestPhone}
                </Fact>
              )}
              {appointment.priceMinor !== null && (
                <Fact icon={Banknote} label="Price">
                  {symbol}
                  {(appointment.priceMinor / 100).toLocaleString()}
                </Fact>
              )}
              {appointment.depositMinor && (
                <Fact icon={Wallet} label="Deposit">
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <span>
                      {symbol}
                      {(appointment.depositMinor / 100).toLocaleString()} (
                      {appointment.depositPercent}%)
                    </span>
                    <Badge
                      variant={getPaymentStatusVariant(
                        appointment.paymentStatus,
                      )}
                    >
                      {appointment.paymentStatus === "succeeded"
                        ? "Received"
                        : appointment.paymentStatus === "reversed"
                          ? "Reversed"
                          : "Pending"}
                    </Badge>
                  </span>
                  {(canConfirmDeposit || appointment.orderId) && (
                    <span className="mt-1.5 flex flex-wrap items-center gap-3">
                      {canConfirmDeposit && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDepositDialogOpen(true)}
                          disabled={isConfirmingDeposit}
                        >
                          Mark deposit received
                        </Button>
                      )}
                      {appointment.orderId && (
                        <Link
                          href={`/sales/orders/${appointment.orderId}`}
                          className="text-xs text-primary underline underline-offset-2"
                        >
                          View order
                        </Link>
                      )}
                    </span>
                  )}
                </Fact>
              )}
            </FactList>

            {!!appointment.metadata?.addons?.length && (
              <div>
                <p className="text-muted-foreground mb-1">Add-ons requested</p>
                <div className="space-y-1 rounded-lg border p-3">
                  {appointment.metadata.addons.map((addon) => {
                    const response =
                      appointment.metadata?.addonResponses?.[addon.id];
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
                <p className="rounded-lg border p-3">
                  {appointment.customerNote}
                </p>
              </div>
            )}

            {appointment.status === "cancelled" &&
              appointment.cancellationReason && (
                <div>
                  <p className="text-muted-foreground mb-1">
                    Cancellation reason
                  </p>
                  <p className="rounded-lg border p-3">
                    {appointment.cancellationReason}
                  </p>
                </div>
              )}

            {canCancel && (
              <div>
                <p className="text-muted-foreground mb-1">
                  {isApprovalRequest
                    ? "Decline reason (optional)"
                    : "Cancellation reason (optional, if cancelling)"}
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
          {canAskForReview && (
            <CopyReviewLinkButton
              appointmentId={appointment.id}
              variant="outline"
              size="default"
            />
          )}
          {canReschedule && (
            <Button
              variant="outline"
              onClick={() => setRescheduleOpen(true)}
              disabled={isSubmitting}
            >
              Reschedule
            </Button>
          )}
          {canConfirm && (
            <Button
              onClick={() =>
                askConfirm({
                  title: isApprovalRequest
                    ? "Accept this booking request?"
                    : "Confirm this appointment?",
                  description: isApprovalRequest
                    ? `${appointment.guestName}'s request for ${formatDateTime(appointment.startAt)} will be confirmed and they'll be notified.`
                    : `${appointment.guestName}'s appointment on ${formatDateTime(appointment.startAt)} will be confirmed.`,
                  confirmLabel: isApprovalRequest
                    ? "Yes, accept it"
                    : "Yes, confirm it",
                  onConfirm: () => act("confirmed"),
                })
              }
              disabled={isSubmitting}
            >
              {isApprovalRequest ? "Accept" : "Confirm"}
            </Button>
          )}
          {canComplete && (
            <Button
              variant="outline"
              onClick={() =>
                askConfirm({
                  title: "Mark this appointment completed?",
                  // Says what it will do to the money, because it does
                  // something to the money: the balance is recorded as
                  // collected and the order closed out.
                  description: outstandingMinor
                    ? `The remaining ${symbol}${(outstandingMinor / 100).toLocaleString()} will be recorded as collected, and the order marked fulfilled.`
                    : `${appointment.guestName}'s appointment will be marked as completed and the order fulfilled.`,
                  confirmLabel: outstandingMinor
                    ? "Completed and paid"
                    : "Yes, mark completed",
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
              onClick={() => {
                // Only asks about the money when there is money to ask
                // about — an unpaid no-show is just a confirm.
                if (noShowNeedsRefundAnswer) {
                  setNoShowOpen(true);
                  return;
                }
                askConfirm({
                  title: "Mark this appointment as no-show?",
                  description: `${appointment.guestName} will be marked as a no-show for this appointment.`,
                  confirmLabel: "Yes, mark no-show",
                  onConfirm: () => act("no_show"),
                });
              }}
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
                  title: isApprovalRequest
                    ? "Decline this booking request?"
                    : "Cancel this appointment?",
                  description: isApprovalRequest
                    ? `${appointment.guestName}'s request for ${formatDateTime(appointment.startAt)} will be declined, the slot released, and they'll be notified.`
                    : `${appointment.guestName}'s appointment on ${formatDateTime(appointment.startAt)} will be cancelled and the slot released. This cannot be undone.`,
                  confirmLabel: isApprovalRequest
                    ? "Yes, decline it"
                    : "Yes, cancel it",
                  destructive: true,
                  onConfirm: () => act("cancelled", cancelReason || undefined),
                })
              }
              disabled={isSubmitting}
            >
              {isApprovalRequest ? "Decline" : "Cancel"}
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

      <AlertDialog
        open={noShowOpen}
        onOpenChange={(next) => !next && setNoShowOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {appointment.guestName} didn&apos;t attend
            </AlertDialogTitle>
            <AlertDialogDescription>
              They paid {symbol}
              {(paidMinor / 100).toLocaleString()}. Did you give it back?
              Keeping it records the booking as earned; refunding it closes the
              order out.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel className="mt-0">Go back</AlertDialogCancel>
            <Button
              variant="outline"
              onClick={() => {
                setNoShowOpen(false);
                void act("no_show", undefined, true);
              }}
            >
              I refunded it
            </Button>
            <Button
              onClick={() => {
                setNoShowOpen(false);
                void act("no_show", undefined, false);
              }}
            >
              I kept it
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={depositDialogOpen}
        onOpenChange={(next) => !next && setDepositDialogOpen(false)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark deposit as received</DialogTitle>
            <DialogDescription>
              Confirm that {symbol}
              {(
                (appointment.depositMinor as number) / 100
              ).toLocaleString()}{" "}
              has been received from {appointment.guestName}. This creates an
              order for the booking and records the payment against it.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Payment method</Label>
              <Select
                value={depositMethod}
                onValueChange={(v) =>
                  setDepositMethod(v as typeof depositMethod)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPOSIT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Reference (optional)</Label>
              <Input
                value={depositReference}
                onChange={(e) => setDepositReference(e.target.value)}
                placeholder="e.g. transfer reference"
                disabled={isConfirmingDeposit}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDepositDialogOpen(false)}
              disabled={isConfirmingDeposit}
            >
              Cancel
            </Button>
            <Button onClick={confirmDeposit} disabled={isConfirmingDeposit}>
              {isConfirmingDeposit ? "Recording…" : "Yes, mark received"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {rescheduleOpen && (
        <RescheduleAppointmentSheet
          open={rescheduleOpen}
          onClose={() => setRescheduleOpen(false)}
          appointment={appointment}
          storeId={activeStoreId ?? ""}
        />
      )}
    </Sheet>
  );
}
