"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { FileText, ImageIcon, Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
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
  const { symbol } = useFormatMoney();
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

  const isSubmitting = createExpense.isPending || updateExpense.isPending;

  const save = async () => {
    // Validated here rather than by a schema: three fields, and the
    // message is more useful pointing at the specific one.
    if (!spentAt) return setError("Pick the date it was spent");
    if (!amount.trim() || Number(amount) <= 0) {
      return setError("Enter an amount greater than zero");
    }
    if (!categoryId) return setError("Choose a category");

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
        <PageHeader title="Expense not found" description="" />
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
      />

      {/* Receipt to the right of the fields rather than under them: it
          is a drop target, and giving it its own column means it stays
          visible while the rest is filled in. */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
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
            <div className="relative sm:max-w-56">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                {symbol()}
              </span>
              <Input
                id="expense-amount"
                inputMode="decimal"
                placeholder="0"
                className="pl-8"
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

          <Field label="Note" htmlFor="expense-note" optional>
            <Textarea
              id="expense-note"
              rows={3}
              maxLength={500}
              placeholder="Anything worth remembering about this one"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>

          {error ? (
            <p className="text-sm text-destructive sm:pl-[11rem]">{error}</p>
          ) : null}
        </div>

        <div className="space-y-2 lg:sticky lg:top-6 lg:self-start">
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
              "flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center transition-colors",
              "hover:border-primary hover:bg-muted/30",
              isDragActive && "border-primary bg-muted/30",
              uploading && "cursor-not-allowed opacity-70",
            )}
          >
            <input {...getInputProps()} />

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
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={receiptPreview}
                    alt="Receipt"
                    className="max-h-40 w-auto rounded-md border object-contain"
                  />
                ) : (
                  <span className="flex size-16 items-center justify-center rounded-lg bg-muted/50">
                    <FileText className="size-8 text-muted-foreground" />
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
                <span className="flex size-16 items-center justify-center rounded-lg bg-muted/50">
                  <ImageIcon className="size-8 text-muted-foreground" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    {isDragActive ? "Drop it here" : "Drag or drop your receipt"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Photo or PDF, up to 10MB
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm">
                  <UploadCloud className="size-4" />
                  Upload a file
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t pt-4">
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
      </div>
    </div>
  );
}
