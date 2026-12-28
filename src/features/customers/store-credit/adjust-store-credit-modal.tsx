"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { FormModal } from "@/shared/ui/form-modal";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useAdjustStoreCredit,
  type AdjustStoreCreditInput,
} from "./use-store-credit";
import { ReceivedIntoField } from "@/features/finance/payments/ui/received-into-field";
import { useDone } from "@/shared/hooks/use-done";

type Method = NonNullable<AdjustStoreCreditInput["moneyReceived"]>["method"];

const today = () => format(new Date(), "yyyy-MM-dd");

/**
 * Adds or takes away store credit by hand, with a reason. "The customer
 * paid this" also records the payment, so the money shows in the cash
 * reports as well as on their balance: for an overpayment or a dropped
 * item from before store credit existed, or a deposit towards a future
 * order.
 */
export function AdjustStoreCreditModal({
  open,
  onClose,
  customerId,
  storeId,
  balanceMinor,
  currency,
}: {
  open: boolean;
  onClose: () => void;
  customerId: string;
  storeId?: string | null;
  balanceMinor: number;
  currency?: string;
}) {
  const { fromMinor, symbol } = useFormatMoney();
  const adjust = useAdjustStoreCredit(customerId);

  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [paid, setPaid] = useState(false);
  const [method, setMethod] = useState<Method>("bank_transfer");
  const [reference, setReference] = useState("");
  const [receivedOn, setReceivedOn] = useState(today());
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDirection("add");
    setAmount("");
    setReason("");
    setPaid(false);
    setMethod("bank_transfer");
    setReference("");
    setReceivedOn(today());
    setError(null);
    adjust.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const value = Number(amount);

  const saved = useDone();
  const submit = () => {
    if (!(value > 0)) return setError("Enter an amount more than 0.");
    if (!reason.trim()) return setError("Give a reason.");
    if (direction === "remove" && Math.round(value * 100) > balanceMinor) {
      return setError(
        `There's only ${fromMinor(balanceMinor, currency)} to take away.`,
      );
    }
    setError(null);
    adjust.mutate(
      {
        direction,
        amount: value,
        reason: reason.trim(),
        moneyReceived:
          direction === "add" && paid
            ? {
                method,
                reference: reference.trim() || undefined,
                bankAccountId: bankAccountId ?? undefined,
                receivedAt: receivedOn
                  ? new Date(`${receivedOn}T12:00:00`).toISOString()
                  : undefined,
              }
            : undefined,
      },
      {
        onSuccess: () => {
          saved.show(onClose);
        },
        onError: (err) => setError((err as Error).message),
      },
    );
  };

  return (
    <FormModal
      open={open}
      title="Adjust store credit"
      submitLabel={direction === "add" ? "Add credit" : "Take away credit"}
      onClose={() => {
        saved.clear();
        onClose();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      isSubmitting={adjust.isPending}
      busyLabel={direction === "add" ? "Adding" : "Taking away"}
      doneLabel={direction === "add" ? "Added" : "Taken away"}
      isDone={saved.isDone}
    >
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Balance now: {fromMinor(balanceMinor, currency)}
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Change</Label>
            <Select
              value={direction}
              onValueChange={(v) => setDirection(v as "add" | "remove")}
            >
              <SelectTrigger size="default" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">Add credit</SelectItem>
                <SelectItem value="remove">Take away credit</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="credit-amount">Amount ({symbol(currency)})</Label>
            <Input
              id="credit-amount"
              type="number"
              min={0.01}
              step={0.01}
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="credit-reason">Reason</Label>
          <Textarea
            id="credit-reason"
            rows={2}
            placeholder={
              direction === "add"
                ? "e.g. Dropped the side table from order SO-1042"
                : "e.g. Added twice by mistake"
            }
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        {direction === "add" && (
          <div className="space-y-4">
            <label className="flex items-start gap-2.5 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={paid}
                onCheckedChange={(v) => setPaid(v === true)}
              />
              <span>
                <span className="font-medium">The customer paid this money</span>
                <span className="block text-muted-foreground">
                  Records the payment too, so it shows in your cash reports.
                  Leave it unticked for goodwill or a correction.
                </span>
              </span>
            </label>

            {paid && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Paid by</Label>
                  <Select
                    value={method}
                    onValueChange={(v) => setMethod(v as Method)}
                  >
                    <SelectTrigger size="default" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">Bank transfer</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="pos">POS machine</SelectItem>
                      <SelectItem value="card_manual">Card</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="credit-received">Received on</Label>
                  <Input
                    id="credit-received"
                    type="date"
                    max={today()}
                    value={receivedOn}
                    onChange={(e) => setReceivedOn(e.target.value)}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="credit-ref">
                    Reference{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="credit-ref"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <ReceivedIntoField
                    open={open && paid}
                    storeId={storeId}
                    method={method}
                    value={bankAccountId}
                    onChange={setBankAccountId}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </FormModal>
  );
}
