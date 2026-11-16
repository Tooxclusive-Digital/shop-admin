"use client";

import { PaymentMethodIcon } from "@/features/billing/payments/ui/payment-method-icon";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/shared/ui/sheet";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import {
  usePaymentLinkPayments,
  type PaymentLinkPayment,
} from "../hooks/use-payment-link-payments";
import type { PaymentLink } from "../hooks/use-payment-links";
import { useFormatMoney } from "@/shared/utils/format-money";
import { paymentMethodLabel } from "@/features/billing/payments/config/payment-method-label";

function statusVariant(status: PaymentLinkPayment["status"]) {
  if (status === "succeeded") return "success" as const;
  if (status === "pending") return "warning" as const;
  return "destructive" as const;
}

function PaymentRow({
  payment,
  onConfirm,
  confirming,
}: {
  payment: PaymentLinkPayment;
  onConfirm: (paymentId: string) => void;
  confirming: boolean;
}) {
  const { fromMinor } = useFormatMoney();
  const isPendingBankTransfer =
    payment.method === "bank_transfer" && payment.status === "pending";

  return (
    <div className="rounded-lg border p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Badge variant={statusVariant(payment.status)}>
          {payment.status === "succeeded"
            ? "Received"
            : payment.status === "pending"
              ? "Pending"
              : "Reversed"}
        </Badge>
        <span className="text-sm font-semibold tabular-nums">
          {fromMinor(payment.amountMinor, payment.currency)}
        </span>
      </div>

      <div className="text-xs text-muted-foreground space-y-0.5">
        <div className="flex justify-between gap-2">
          <span>Method</span>
          <span className="flex items-center gap-1.5 font-medium text-foreground">
            <PaymentMethodIcon method={payment.method} className="size-3.5" />
            {payment.method === "gateway"
              ? (payment.provider ?? "Gateway")
              : paymentMethodLabel(payment.method)}
          </span>
        </div>
        {payment.providerRef && (
          <div className="flex justify-between gap-2">
            <span>Reference</span>
            <span className="font-mono text-[11px] text-foreground truncate max-w-[180px]">
              {payment.providerRef}
            </span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span>Date</span>
          <span className="text-foreground">
            {new Date(payment.createdAt).toLocaleString()}
          </span>
        </div>
      </div>

      {isPendingBankTransfer && (
        <Button
          size="sm"
          className="w-full mt-1"
          onClick={() => onConfirm(payment.id)}
          disabled={confirming}
        >
          {confirming ? "Confirming…" : "Mark as received"}
        </Button>
      )}
    </div>
  );
}

export function PaymentLinkPaymentsSheet({
  link,
  onClose,
}: {
  link: PaymentLink | null;
  onClose: () => void;
}) {
  const { list, finalizeBankTransfer } = usePaymentLinkPayments(
    link?.id ?? null,
  );
  const payments = list.data ?? [];

  return (
    <Sheet open={!!link} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="min-w-[420px] bg-card overflow-auto">
        <SheetHeader>
          <SheetTitle>Payments</SheetTitle>
          <SheetDescription>
            {link ? `Payments received for "${link.title}"` : ""}
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-4 space-y-3">
          {list.isLoading ? (
            <Loading />
          ) : payments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No payments received for this link yet.
            </p>
          ) : (
            payments.map((p) => (
              <PaymentRow
                key={p.id}
                payment={p}
                onConfirm={(paymentId) =>
                  finalizeBankTransfer.mutate(paymentId)
                }
                confirming={
                  finalizeBankTransfer.isPending &&
                  finalizeBankTransfer.variables === p.id
                }
              />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
