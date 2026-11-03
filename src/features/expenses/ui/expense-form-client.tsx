"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import {
  FileText,
  ImageIcon,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { hasPermission } from "@/lib/auth/has-permission";
import { cn } from "@/lib/utils";

import { uploadReceipt } from "../api/expenses.api";
import { useExpenseLookups, useExpenses } from "../hooks/use-expenses";
import type { ExpenseInput } from "../types/expense.type";
import { CreateCombobox } from "./create-combobox";

const LIST_HREF = "/sales/expenses";

/** 10MB, the same ceiling Zoho puts on a receipt. Big enough for a phone
 *  photo, small enough that a mis-picked video is caught here rather than
 *  after a long upload. */
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

/** Today as YYYY-MM-DD in the browser's own timezone — a merchant
 *  recording today's spending should not be shown yesterday because UTC
 *  has not caught up. */
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

/**
 * A field row: label on the left, control on the right.
 *
 * Aligning the labels in a column gives the eye one edge to travel down
 * instead of a new starting point per field, which is what makes a form
 * this length scannable.
 */
function Field({
  label,
  htmlFor,
  optional,
  children,
}: {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start sm:gap-4">
      <Label htmlFor={htmlFor} className="sm:pt-2.5">
        {label}
        {optional ? (
          <span className="ml-1.5 font-normal text-muted-foreground">
            optional
          </span>
        ) : null}
      </Label>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function ExpenseFormClient({ expenseId }: { expenseId?: string }) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { symbol, money } = useFormatMoney();
  // Some currencies have no single-glyph symbol and fall back to the ISO
  // code ("CHF"), which needs more room than "₦" or "$".
  const currencySymbol = symbol();
  const { permissions } = useAuthPermissions();
  const { activeStoreId } = useStoreScope();
  const isEdit = !!expenseId;

  const canSubmit = hasPermission(permissions, [
    isEdit ? "expenses.update" : "expenses.create",
  ]);

  const { categories, suppliers, createCategory, createSupplier } =
    useExpenseLookups();

  // Wide window: this page is reached from the list, so the expense is
  // usually already cached — but a direct link to an older one has to
  // find it too.
  const { expenses, isLoading, createExpense, updateExpense } = useExpenses({
    limit: 200,
  });
  const existing = isEdit
    ? expenses.find((e) => e.id === expenseId)
    : undefined;

  const [spentAt, setSpentAt] = useState(today());
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // A prepaid payment — rent, insurance, an annual subscription — covers
  // months it was not paid in. Off by default: most expenses are one-offs.
  const [isPrepaid, setIsPrepaid] = useState(false);
  const [coversFrom, setCoversFrom] = useState("");
  const [coversTo, setCoversTo] = useState("");
  const [receiptKey, setReceiptKey] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!existing) return;
    setSpentAt(existing.spentAt);
    setAmount(existing.amount);
    setCategoryId(existing.categoryId);
    setSupplierId(existing.supplierId);
    setNote(existing.note ?? "");
    setIsPrepaid(!!existing.coversFrom);
    setCoversFrom(existing.coversFrom ?? "");
    setCoversTo(existing.coversTo ?? "");
    setReceiptKey(existing.receiptKey);
    setReceiptName(existing.receiptKey ? "Receipt attached" : null);
    // The signed URL from the list is what makes an already-saved receipt
    // visible here rather than just named.
    setReceiptPreview(existing.receiptUrl ?? null);
  }, [existing]);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;

      if (file.size > MAX_RECEIPT_BYTES) {
        toast.error("That receipt is over 10MB — try a smaller photo");
        return;
      }

      setUploading(true);
      try {
        const key = await uploadReceipt(axios, file);
        setReceiptKey(key);
        setReceiptName(file.name);
        // Shown straight from the picked file: the S3 object is private,
        // so there is no readable URL until the server signs one.
        setReceiptPreview(
          file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        );
      } catch {
        toast.error("Could not upload that receipt");
      } finally {
        setUploading(false);
      }
    },
    [axios],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/*": [],
      "application/pdf": [".pdf"],
    },
    maxFiles: 1,
    multiple: false,
    disabled: uploading,
    onDrop: (accepted) => void handleFile(accepted[0]),
  });

  const clearReceipt = () => {
    setReceiptKey(null);
    setReceiptName(null);
    setReceiptPreview(null);
  };

  // Echoed in the header so the merchant sees the record taking shape
  // rather than only a set of inputs.
  const categoryName =
    categories.find((c) => c.id === categoryId)?.name ?? null;
  const supplierName = suppliers.find((s) => s.id === supplierId)?.name ?? null;
  const amountNumber = Number.isFinite(Number(amount.trim()))
    ? Number(amount.trim())
    : null;
  const spentAtLabel = spentAt
    ? new Date(`${spentAt}T00:00:00`).toLocaleDateString(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  /**
   * What the payment works out to per month, shown before saving.
   *
   * Months rather than days because that is how a merchant thinks about
   * rent — and seeing "₦200,000 per month across 12 months" makes a
   * mistyped end date obvious in a way a date range does not.
   */
  const perMonth = useMemo(() => {
    const total = Number(amount);
    if (!isPrepaid || !coversFrom || !coversTo || !Number.isFinite(total)) {
      return null;
    }
    if (total <= 0 || coversTo < coversFrom) return null;

    const from = new Date(`${coversFrom}T00:00:00`);
    const to = new Date(`${coversTo}T00:00:00`);
    const days = Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
    if (days < 1) return null;

    const months = Math.max(1, Math.round(days / 30.44));
    return { amount: total / months, months };
  }, [isPrepaid, coversFrom, coversTo, amount]);

  const isSubmitting = createExpense.isPending || updateExpense.isPending;

  const save = async () => {
    // Validated here rather than by a schema: three fields, and the
    // message is more useful pointing at the specific one.
    if (!spentAt) return setError("Pick the date it was spent");
    if (!amount.trim() || Number(amount) <= 0) {
      return setError("Enter an amount greater than zero");
    }
    if (!categoryId) return setError("Choose a category");
    if (isPrepaid) {
      if (!coversFrom || !coversTo) {
        return setError("A period needs both a start and an end date");
      }
      if (coversTo < coversFrom) {
        return setError("The period ends before it starts");
      }
    }

    setError(null);
    const values: ExpenseInput = {
      spentAt,
      amount: amount.trim(),
      categoryId,
      supplierId: supplierId ?? null,
      note: note.trim() ? note.trim() : null,
      receiptKey,
      // Scoped to the store it was spent for, like every other record
      // here — a merchant running two shops needs to know which one the
      // rent belongs to. Null only when no store is selected.
      storeId: activeStoreId,
      // Null clears it, turning a prepaid expense back into a one-off.
      coversFrom: isPrepaid ? coversFrom : null,
      coversTo: isPrepaid ? coversTo : null,
    };

    try {
      if (isEdit && expenseId) {
        await updateExpense.mutateAsync({ id: expenseId, payload: values });
        toast.success("Expense updated");
      } else {
        await createExpense.mutateAsync(values);
      }
      router.push(LIST_HREF);
    } catch {
      // The hooks already toast the backend's message; this only stops
      // the navigation.
    }
  };

  if (isEdit && isLoading) return <Loading />;

  // A stale link, or an expense deleted in another tab. Said plainly
  // rather than rendering a blank form that would silently create a
  // second one on submit.
  if (isEdit && !isLoading && !existing) {
    return (
      <div className="space-y-4">
        <BackButton href={LIST_HREF} label="Back to expenses" />
        <PageHeader
          title="Expense not found"
          description=""
          tooltip="This expense may have been deleted, or the link is out of date. Your recorded expenses are listed under Expenses."
        />
        <p className="text-sm text-muted-foreground">
          This expense no longer exists.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <BackButton href={LIST_HREF} label="Back to expenses" />

      <PageHeader
        title={isEdit ? "Edit expense" : "Record an expense"}
        description="What you spent, and what it was for."
        tooltip="Pick a category so you can see where your money goes, and add a supplier if you buy from them often. Attach a receipt and it stays private to your account."
      />

      {/* One card, the way billing does it: a tinted header carrying the
          figure that matters, then the inputs beneath a rule. The receipt
          keeps its own column — it is a drop target, so it has to stay
          visible while the rest is filled in. */}
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="relative bg-linear-to-br from-primary/10 via-primary/5 to-background px-6 pb-7 pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {isEdit ? "Editing an expense" : "New expense"}
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                {categoryName ?? "Uncategorised"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {supplierName
                  ? `Paid to ${supplierName}`
                  : "No supplier recorded"}
              </p>
            </div>

            {/* The amount echoed back at a size worth double-checking —
                this is the number that ends up against the month's sales. */}
            <div className="shrink-0 text-right">
              <p className="text-3xl font-bold tabular-nums">
                {money(amountNumber ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground">
                {spentAtLabel ?? "no date set"}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-8 border-t px-6 py-6 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-5 lg:col-span-7">
            <Field label="Date" htmlFor="expense-date">
              <Input
                id="expense-date"
                type="date"
                className="sm:max-w-56"
                value={spentAt}
                onChange={(e) => setSpentAt(e.target.value)}
              />
            </Field>

            <Field label="Amount" htmlFor="expense-amount">
              {/* The symbol goes through Input's own leftIcon slot. Input
                  wraps the field in its own relative container with an
                  opaque background, so a span positioned outside it renders
                  behind the input and is never seen.

                  leftIcon assumes a 20px icon and applies pl-10; a single
                  currency glyph needs far less, so the number is pulled
                  back beside it rather than left floating. */}
              <div className="sm:max-w-56">
                <Input
                  id="expense-amount"
                  inputMode="decimal"
                  placeholder="0"
                  leftIcon={<span className="text-sm">{currencySymbol}</span>}
                  className={currencySymbol.length > 1 ? "pl-12" : "pl-8"}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </Field>

            <Field label="Category">
              <CreateCombobox
                options={categories}
                value={categoryId}
                onChange={setCategoryId}
                onCreate={(name) => createCategory.mutateAsync(name)}
                isCreating={createCategory.isPending}
                placeholder="Rent, Transport, Data…"
                addTitle="New category"
                addDescription="What kind of spending is this? Rent, Transport, Data…"
                addLabel="Add category"
                emptyLabel="No categories yet — add one with the + button."
              />
            </Field>

            <Field label="Supplier" optional>
              <CreateCombobox
                options={suppliers}
                value={supplierId}
                onChange={setSupplierId}
                onCreate={(name) => createSupplier.mutateAsync(name)}
                isCreating={createSupplier.isPending}
                placeholder="Who you paid"
                addTitle="New supplier"
                addDescription="Who did you pay? A name is all this needs."
                addLabel="Add supplier"
                emptyLabel="No suppliers yet — add one with the + button."
                allowClear
              />
            </Field>

            {/* Rent, insurance and annual subscriptions are usually paid
                a year or two upfront here. Marked as covering a period,
                Profit & Loss spreads the amount across the months it
                covers rather than dropping all of it into one. */}
            <Field label="Period" optional>
              <div className="space-y-3">
                <label className="flex items-start gap-2.5">
                  <Checkbox
                    checked={isPrepaid}
                    onCheckedChange={(v) => setIsPrepaid(!!v)}
                    className="mt-0.5"
                  />
                  <span className="text-sm">
                    This covers a period
                    <span className="block text-xs text-muted-foreground">
                      For rent, insurance or anything paid upfront
                    </span>
                  </span>
                </label>

                {isPrepaid ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <span className="text-xs text-muted-foreground">
                          From
                        </span>
                        <Input
                          type="date"
                          value={coversFrom}
                          onChange={(e) => setCoversFrom(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs text-muted-foreground">
                          To
                        </span>
                        <Input
                          type="date"
                          value={coversTo}
                          onChange={(e) => setCoversTo(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* The arithmetic, before they save — a mistyped end
                        date is obvious against a monthly figure. */}
                    {perMonth ? (
                      <p className="text-xs text-muted-foreground">
                        {money(perMonth.amount)} per month across{" "}
                        {perMonth.months}{" "}
                        {perMonth.months === 1 ? "month" : "months"}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </Field>

            <Field label="Note" htmlFor="expense-note" optional>
              {/* Textarea ships with field-sizing-content, which resolves
                  height from the text and so beats a plain h-48. Turned
                  back to fixed sizing for the height to hold. */}
              <Textarea
                id="expense-note"
                maxLength={500}
                className="h-48 resize-y field-sizing-fixed"
                placeholder="Anything worth remembering about this one"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>

            {error ? (
              <p className="text-sm text-destructive sm:pl-44">{error}</p>
            ) : null}
          </div>

          <div className="space-y-2.5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <Label>
                Receipt
                <span className="ml-1.5 font-normal text-muted-foreground">
                  optional
                </span>
              </Label>

              {receiptKey ? (
                <button
                  type="button"
                  onClick={clearReceipt}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline"
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </button>
              ) : null}
            </div>

            <div
              {...getRootProps()}
              className={cn(
                "group flex min-h-72 cursor-pointer flex-col items-center justify-center gap-4",
                "rounded-xl border border-dashed p-6 text-center",
                "bg-linear-to-b from-muted/30 to-transparent",
                "transition-all duration-200 hover:border-primary/50 hover:from-muted/50",
                isDragActive && "border-primary from-primary/10 to-primary/5",
                uploading && "cursor-not-allowed opacity-70",
              )}
            >
              {/* react-dropzone does not hide this itself — left
                  visible, the browser paints its own "No file chosen". */}
              <input {...getInputProps()} className="sr-only" />

              {uploading ? (
                <>
                  <Loader2 className="size-8 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Uploading…</p>
                </>
              ) : receiptKey ? (
                <>
                  {/* A photo is worth showing; a PDF has nothing to show,
                      so it gets an icon and its filename instead. */}
                  {receiptPreview ? (
                    <AppImage
                      width={320}
                      height={176}
                      src={receiptPreview}
                      alt="Receipt"
                      className="max-h-44 w-auto rounded-lg border object-contain shadow-sm"
                    />
                  ) : (
                    <span className="flex size-20 items-center justify-center rounded-2xl bg-linear-to-b from-muted/80 to-muted/30 ring-1 ring-border/60 ring-offset-4 ring-offset-background">
                      <FileText className="size-9 text-muted-foreground/80" />
                    </span>
                  )}
                  <p className="max-w-full truncate text-sm font-medium">
                    {receiptName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Click or drop to replace
                  </p>
                </>
              ) : (
                <>
                  {/* Concentric rings behind the icon: the panel is mostly
                      empty by nature, so the depth is what stops it reading
                      as a hole in the page. */}
                  <span
                    className={cn(
                      "flex size-20 items-center justify-center rounded-2xl",
                      "bg-linear-to-b from-muted/80 to-muted/30",
                      "ring-1 ring-border/60 ring-offset-4 ring-offset-background",
                      "transition-transform duration-300 group-hover:scale-105",
                      isDragActive && "scale-105",
                    )}
                  >
                    <ImageIcon className="size-9 text-muted-foreground/80" />
                  </span>

                  <div className="space-y-1">
                    <p className="text-sm font-medium tracking-tight">
                      {isDragActive
                        ? "Drop it here"
                        : "Drag or drop your receipt"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Photo or PDF, up to 10MB
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-2 rounded-md border bg-background px-3.5 py-2",
                      "text-sm font-medium shadow-xs transition-colors",
                      "group-hover:border-primary/40 group-hover:bg-muted/50",
                    )}
                  >
                    <UploadCloud className="size-4" />
                    Upload a file
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <FormActionBar>
        <Button
          type="button"
          onClick={save}
          disabled={!canSubmit || isSubmitting || uploading}
          isLoading={isSubmitting}
        >
          {isEdit ? "Save changes" : "Record expense"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(LIST_HREF)}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
      </FormActionBar>
    </div>
  );
}
