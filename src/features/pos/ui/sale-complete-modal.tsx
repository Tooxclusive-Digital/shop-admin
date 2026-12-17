"use client";

import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useGenerateGiftReceiptPdf,
  useGeneratePaymentReceiptPdf,
} from "@/features/finance/payments/hooks/use-payment-receipt";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { PiCheckCircleFill, PiGift, PiPrinterFill } from "react-icons/pi";
import type { POSOrder } from "../types/pos.type";

type Props = {
  open: boolean;
  onClose: () => void;
  order: POSOrder | null;
};

/**
 * Shown after a sale where money was taken at the counter — visual
 * pattern mirrors CompleteOrderModal's icon-badge-circle + centered stat,
 * so the checkout flow reads as one continuous thing rather than a
 * payment step followed by an unrelated dialog style. A Payment First
 * sale with a deposit or full payment shows what was paid, the balance
 * left on its invoice and whether its stock is held; one with no payment
 * goes straight to its invoice instead (see sales-transaction-client.tsx).
 */
export function SaleCompleteModal({ open, onClose, order }: Props) {
  const { money } = useFormatMoney();
  const router = useRouter();
  const axios = useAxiosAuth();
  const { mutate: printReceipt, isPending: isPrinting } =
    useGeneratePaymentReceiptPdf(axios);
  const { mutate: printGiftReceipt, isPending: isPrintingGift } =
    useGenerateGiftReceiptPdf(axios);

  if (!order) return null;
  const paymentFirst = order.fulfillmentModel === "payment_first";
  const paid = paymentFirst
    ? (order.amountPaidMajor ?? order.totalMajor)
    : order.totalMajor;
  const balance = paymentFirst ? (order.balanceMajor ?? 0) : 0;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {paymentFirst ? "Order Confirmed" : "Sale Complete"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-1.5 py-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PiCheckCircleFill size={20} />
          </div>
          <p className="text-sm text-muted-foreground">Amount paid</p>
          <p className="text-3xl font-bold">{money(paid, order.currency)}</p>
        </div>

        <div className="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Order number</span>
            <span className="font-medium">{order.orderNumber}</span>
          </div>
          {(order.storeCreditMajor ?? 0) > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Paid with store credit</span>
              <span className="font-medium">
                {money(order.storeCreditMajor, order.currency)}
              </span>
            </div>
          )}
          {order.receiptNumber && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Receipt number</span>
              <span className="font-medium">{order.receiptNumber}</span>
            </div>
          )}
          {paymentFirst && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Balance due</span>
                <span className="font-medium">
                  {balance > 0 ? money(balance, order.currency) : "Paid in full"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Stock</span>
                <span className="font-medium">
                  {order.stockHeld ? "Held" : "Not held"}
                </span>
              </div>
            </>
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
          {order.paymentId && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={() => printGiftReceipt(order.paymentId!)}
              disabled={isPrintingGift}
              isLoading={isPrintingGift}
            >
              <PiGift size={16} className="mr-1.5" />
              Gift receipt (no prices)
            </Button>
          )}
          {paymentFirst && order.invoiceId && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => {
                onClose();
                router.push(`/sales/invoices/${order.invoiceId}`);
              }}
            >
              Open invoice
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
