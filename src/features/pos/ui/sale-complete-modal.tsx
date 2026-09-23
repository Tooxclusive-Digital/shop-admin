"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useGeneratePaymentReceiptPdf } from "@/features/billing/payments/hooks/use-payment-receipt";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { PiCheckCircleFill, PiPrinterFill } from "react-icons/pi";
import type { POSOrder } from "../types/pos.type";

type Props = {
  open: boolean;
  onClose: () => void;
  order: POSOrder | null;
};

/**
 * Shown after a completed (paid-at-the-counter) sale — visual pattern
 * mirrors CompleteOrderModal's icon-badge-circle + centered stat, so the
 * checkout flow reads as one continuous thing rather than a payment step
 * followed by an unrelated dialog style. Only ever opens for stock_first
 * checkouts (see sales-transaction-client.tsx): payment_first has
 * nothing paid at the counter to receipt, and already redirects the
 * cashier straight to the invoice instead.
 */
export function SaleCompleteModal({ open, onClose, order }: Props) {
  const { money } = useFormatMoney();
  const axios = useAxiosAuth();
  const { mutate: printReceipt, isPending: isPrinting } =
    useGeneratePaymentReceiptPdf(axios);

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Sale Complete</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-1.5 py-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PiCheckCircleFill size={20} />
          </div>
          <p className="text-sm text-muted-foreground">Amount paid</p>
          <p className="text-3xl font-bold">
            {money(order.totalMajor, order.currency)}
          </p>
        </div>

        <div className="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Order number</span>
            <span className="font-medium">{order.orderNumber}</span>
          </div>
          {order.receiptNumber && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Receipt number</span>
              <span className="font-medium">{order.receiptNumber}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {order.paymentId && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => printReceipt(order.paymentId!)}
              disabled={isPrinting}
              isLoading={isPrinting}
            >
              <PiPrinterFill size={18} className="mr-1.5" />
              {isPrinting ? "Opening receipt…" : "Print receipt"}
            </Button>
          )}
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={onClose}
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
