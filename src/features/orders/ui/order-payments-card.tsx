"use client";

import { useSession } from "next-auth/react";
import { PaymentMethodIcon } from "@/features/finance/payments/ui/payment-method-icon";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";
import { format } from "date-fns";
import { H3 } from "@/shared/ui/typography";
import {
  keptAsCreditMinor,
  useStoreCredit,
} from "@/features/customers/store-credit/use-store-credit";
import { useFormatMoney } from "@/shared/utils/format-money";
import { minorToMajor } from "@/features/finance/invoices/schema/invoice.schema";
import {
  useGetPayments,
  useGetPaymentEvidence,
  useFinalizePendingOrderBankTransferPayment,
} from "@/features/finance/payments/hooks/use-payments";
import {
  useGenerateOrderGiftReceiptPdf,
  useGeneratePaymentReceiptPdf,
} from "@/features/finance/payments/hooks/use-payment-receipt";
import { PiGift } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
import { Printer } from "lucide-react";
import { useState } from "react";
import type { Payment } from "@/features/finance/payments/types/payment.type";
import { paymentMethodLabel } from "@/features/finance/payments/config/payment-method-label";
import { toast } from "sonner";

// ── Pending bank-transfer review (evidence + confirm) ──────────────────────

function PendingBankTransferPayment({
  payment,
  session,
  axios,
}: {
  payment: Payment;
  session: Session | null;
  axios: AxiosInstance;
}) {
  const { data: evidence = [] } = useGetPaymentEvidence(
    payment.id,
    session,
    axios,
  );
  const finalize = useFinalizePendingOrderBankTransferPayment(session, axios);
  const { money } = useFormatMoney();

  return (
    <div className="border rounded-lg p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <div className="flex flex-col min-w-0">
          <span className="font-medium">Bank Transfer</span>
          <span className="text-xs text-muted-foreground">
            {payment.createdAt
              ? format(new Date(payment.createdAt), "dd MMM yyyy")
              : "—"}
            {payment.bankAccountLabel ? ` · ${payment.bankAccountLabel}` : ""}
            {payment.reference ? ` · ${payment.reference}` : ""}
          </span>
        </div>
        <span className="font-semibold shrink-0">
          {money(
            Number(minorToMajor(payment.amountMinor ?? 0)),
            payment.currency,
          )}
        </span>
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">
          Uploaded evidence
        </p>
        {evidence.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No payment evidence uploaded yet.
          </p>
        ) : (
          evidence.map((file) => (
            <a
              key={file.id}
              href={file.url}
              target="_blank"
              rel="noreferrer"
              className="block text-sm text-primary underline truncate"
            >
              {file.fileName}
            </a>
          ))
        )}
      </div>

      <Button
        size="sm"
        className="w-full"
        data-tour="order-confirm-transfer"
        isLoading={finalize.isPending}
        onClick={() =>
          finalize.mutate(
            {
              paymentId: payment.id,
              evidenceRequired: true,
              orderId: payment.orderId,
            },
            {
              onSuccess: () => toast.success("Payment confirmed"),
            },
          )
        }
      >
        Confirm Payment
      </Button>
    </div>
  );
}

export function OrderPaymentsCard({
  orderId,
  orderTotal,
  currency,
  session,
  axios,
  customerId,
}: {
  orderId: string;
  orderTotal: number;
  currency: string;
  session: Session | null;
  axios: AxiosInstance;
  /** For what's been kept from this order as their store credit. */
  customerId?: string | null;
}) {
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);
  const receiptPdf = useGeneratePaymentReceiptPdf(axios);
  const giftReceipt = useGenerateOrderGiftReceiptPdf(axios);
  const { money } = useFormatMoney();
  const { data: credit } = useStoreCredit(customerId);
  // Paid on this order but moved to the customer's store credit: an item
  // dropped, the order cut below what was paid, or a payment for too much.
  const keptMinor = keptAsCreditMinor(credit?.entries, orderId);

  const { data: payments = [] } = useGetPayments(
    { orderId, limit: 50, offset: 0 },
    session,
    axios,
  );

  const succeeded = payments.filter((p) => p.status === "succeeded");
  const pendingReview = payments.filter(
    (p) => p.status === "pending" && p.method === "bank_transfer",
  );

  if (succeeded.length === 0 && pendingReview.length === 0) return null;

  const paidMinor = succeeded.reduce((sum, p) => sum + (p.amountMinor ?? 0), 0);
  const paid = Number(minorToMajor(paidMinor));
  const remaining = Math.max(orderTotal - (paid - keptMinor / 100), 0);

  const onReceipt = async (paymentId: string) => {
    setReceiptLoadingId(paymentId);
    try {
      await receiptPdf.mutateAsync(paymentId);
    } finally {
      setReceiptLoadingId(null);
    }
  };

  return (
    <div
      className="space-y-3 rounded-xl border px-5 py-4"
      data-tour="order-payments"
    >
      <div className="flex items-center justify-between">
        <H3 className="text-base">Payments</H3>
        <span className="text-xs text-muted-foreground">
          {succeeded.length} recorded
        </span>
      </div>

      {pendingReview.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Awaiting review
          </p>
          {pendingReview.map((p) => (
            <PendingBankTransferPayment
              key={p.id}
              payment={p}
              session={session}
              axios={axios}
            />
          ))}
        </div>
      )}

      <div className="space-y-2">
        {succeeded.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <div className="flex flex-col min-w-0">
              <span className="flex items-center gap-2 font-medium truncate">
                <PaymentMethodIcon method={p.method} />
                {paymentMethodLabel(p.method)}
              </span>
              <span className="text-xs text-muted-foreground">
                {p.createdAt
                  ? format(new Date(p.createdAt), "dd MMM yyyy")
                  : "—"}
                {p.bankAccountLabel ? ` · ${p.bankAccountLabel}` : ""}
                {p.reference ? ` · ${p.reference}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-semibold">
                {money(Number(minorToMajor(p.amountMinor ?? 0)), p.currency)}
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                disabled={receiptLoadingId === p.id}
                onClick={() => onReceipt(p.id)}
                title="Print receipt"
              >
                <Printer className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t pt-2 flex justify-between text-sm font-medium">
        <span>Paid</span>
        <span>{money(paid, currency)}</span>
      </div>
      {keptMinor > 0 && (
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Kept as store credit</span>
          <span>−{money(keptMinor / 100, currency)}</span>
        </div>
      )}
      {remaining > 0 && (
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Outstanding</span>
          <span>{money(remaining, currency)}</span>
        </div>
      )}
      {succeeded.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 -ml-2 px-2 text-muted-foreground"
          onClick={() => giftReceipt.mutate(orderId)}
          disabled={giftReceipt.isPending}
          isLoading={giftReceipt.isPending}
        >
          <PiGift className="mr-1.5 h-3.5 w-3.5" />
          Gift receipt
        </Button>
      )}
    </div>
  );
}
