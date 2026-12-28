// src/modules/billing/invoice/ui/record-payment-modal.tsx
"use client";

import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDone } from "@/shared/hooks/use-done";
import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useRecordInvoicePayment } from "../hooks/use-invoices";
import { PaymentMethod } from "../types/invoice.type";
import { ImageDropzone } from "@/shared/ui/image-dropzone";
import {
  recordPaymentSchema,
  RecordPaymentValues,
} from "../schema/record-payment.schema";
import { useStoreCredit } from "@/features/customers/store-credit/use-store-credit";
import { OverpaymentCredit } from "@/features/customers/store-credit/overpayment-credit";
import { useFormatMoney } from "@/shared/utils/format-money";
import { ReceivedIntoField } from "@/features/finance/payments/ui/received-into-field";

type Props = {
  open: boolean;
  onClose: () => void;

  invoiceId: string;
  currency: string;

  defaultAmountMinor?: number;
  /** The invoice's customer: their store credit can pay, and a payment for
   * more than is owed can be kept as their credit. */
  customerId?: string | null;
  /** The invoice's store: its accounts and the company-wide ones. */
  storeId?: string | null;
};

export function RecordPaymentSheet({
  open,
  onClose,
  invoiceId,
  currency,
  defaultAmountMinor,
  customerId,
  storeId,
}: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [creditExtra, setCreditExtra] = useState(false);
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const { fromMinor } = useFormatMoney();
  const { data: credit } = useStoreCredit(open ? customerId : null);
  const creditMinor = credit?.balanceMinor ?? 0;

  const defaultAmountMajor =
    typeof defaultAmountMinor === "number"
      ? Number((defaultAmountMinor / 100).toFixed(2))
      : 0;

  const form = useForm<RecordPaymentValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      method: "bank_transfer",
      amount: defaultAmountMajor,
      currency,
      reference: "",
      evidenceDataUrl: null,
      evidenceFileName: null,
      evidenceNote: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;
  const recorded = useDone();
  const recordPayment = useRecordInvoicePayment(
    invoiceId,
    setSubmitError,
    () =>
      recorded.show(() => {
        form.reset();
        onClose();
      }),
  );

  const description = useMemo(() => {
    return "Record a payment against this invoice. Partial payments are supported. You can also attach evidence (receipt screenshot or PDF).";
  }, []);

  const amountValue =
    Number(useWatch({ control: form.control, name: "amount" })) || 0;
  const methodValue = useWatch({ control: form.control, name: "method" });
  const overpaid =
    typeof defaultAmountMinor === "number" &&
    Math.round(amountValue * 100) > defaultAmountMinor;

  const submit = form.handleSubmit(async (values) => {
    if (overpaid && values.method === "store_credit") {
      setSubmitError("Store credit can't pay more than is owed.");
      return;
    }
    if (overpaid && !creditExtra) {
      setSubmitError(
        customerId
          ? "That's more than is owed. Tick the box to keep the extra as store credit, or lower the amount."
          : "That's more than is owed.",
      );
      return;
    }
    // recordPayment is the function returned by useCreateMutation(...)
    await recordPayment({
      creditExtra: overpaid ? true : undefined,
      amount: Number(values.amount), // MAJOR
      currency: values.currency,
      method: values.method as PaymentMethod,
      reference: values.reference?.trim() || undefined,
      bankAccountId: bankAccountId ?? undefined,

      evidenceDataUrl: values.evidenceDataUrl || undefined,
      evidenceFileName: values.evidenceFileName || undefined,
      evidenceNote: values.evidenceNote?.trim() || undefined,
    });
  });

  return (
    <FormSheet
      open={open}
      onClose={() => {
        if (!isSubmitting) {
          recorded.clear();
          setCreditExtra(false);
          setSubmitError(null);
          form.reset({
            method: "bank_transfer",
            amount: defaultAmountMajor,
            currency,
            reference: "",
            evidenceDataUrl: null,
            evidenceFileName: null,
            evidenceNote: "",
          });
          onClose();
        }
      }}
      mode="edit"
      title="Record payment"
      description={description}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      isSubmitting={isSubmitting}
      submitLabel="Record"
      busyLabel="Recording"
      doneLabel="Recorded"
      isDone={recorded.isDone}
      cancelLabel="Back"
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="method"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Method</FormLabel>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v as PaymentMethod);
                      // Credit pays what it can: the balance, at most
                      // what's owed.
                      if (v === "store_credit") {
                        const owed = defaultAmountMinor ?? creditMinor;
                        form.setValue(
                          "amount",
                          Math.min(creditMinor, owed) / 100,
                        );
                      }
                    }}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">
                        Bank transfer
                      </SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="pos">Card (POS machine)</SelectItem>
                      <SelectItem value="card_manual">Card (manual)</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      {creditMinor > 0 && (
                        <SelectItem value="store_credit">
                          Store credit
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </FormControl>
                {creditMinor > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {fromMinor(creditMinor, currency)} store credit available
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <ReceivedIntoField
            open={open}
            storeId={storeId}
            method={methodValue}
            value={bankAccountId}
            onChange={setBankAccountId}
            disabled={isSubmitting}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="e.g. 50.00"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reference"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reference (optional)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="e.g. Transfer ref / POS ref"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {/* Not once recorded: the balance has moved on by then. */}
          {!recorded.isDone &&
            methodValue !== "store_credit" &&
            typeof defaultAmountMinor === "number" && (
              <OverpaymentCredit
                amount={amountValue}
                remaining={defaultAmountMinor / 100}
                currency={currency}
                hasCustomer={!!customerId}
                checked={creditExtra}
                onCheckedChange={setCreditExtra}
              />
            )}

          {/* Evidence upload */}
          <FormField
            control={form.control}
            name="evidenceDataUrl"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <ImageDropzone
                    value={(field.value as string | null) ?? null}
                    disabled={isSubmitting}
                    onChange={(dataUrl, info) => {
                      field.onChange(dataUrl);
                      form.setValue(
                        "evidenceFileName",
                        info?.fileName ?? null,
                        {
                          shouldDirty: true,
                        },
                      );
                    }}
                    accept={{ "image/*": [], "application/pdf": [] }}
                    helperText="Optional. Upload receipt screenshot or bank slip PDF."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* <FormField
            control={form.control}
            name="evidenceNote"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Evidence note (optional)</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="e.g. Screenshot from customer, bank confirmation, teller name…"
                    disabled={isSubmitting}
                    className="min-h-20"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          /> */}

          {submitError ? (
            <div className="text-sm text-red-600">{submitError}</div>
          ) : null}
        </div>
      </Form>
    </FormSheet>
  );
}
