"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip, X } from "lucide-react";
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

import { uploadReceipt } from "../api/expenses.api";
import { useExpenseLookups, useExpenses } from "../hooks/use-expenses";
import type { ExpenseInput } from "../types/expense.type";
import { CreateCombobox } from "./create-combobox";

const LIST_HREF = "/sales/expenses";

/** Today as YYYY-MM-DD in the browser's own timezone — a merchant
 *  recording today's spending should not be shown yesterday because UTC
 *  has not caught up. */
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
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
  }, [existing]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const key = await uploadReceipt(axios, file);
      setReceiptKey(key);
      setReceiptName(file.name);
    } catch {
      toast.error("Could not upload that receipt");
    } finally {
      setUploading(false);
    }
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
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="expense-date">Date</Label>
              <Input
                id="expense-date"
                type="date"
                value={spentAt}
                onChange={(e) => setSpentAt(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expense-amount">Amount</Label>
              <div className="relative">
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
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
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
          </div>

          <div className="space-y-1.5">
            <Label>
              Supplier
              <span className="ml-1.5 font-normal text-muted-foreground">
                optional
              </span>
            </Label>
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
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-note">
              Note
              <span className="ml-1.5 font-normal text-muted-foreground">
                optional
              </span>
            </Label>
            <Textarea
              id="expense-note"
              rows={2}
              maxLength={500}
              placeholder="Anything worth remembering about this one"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <div className="space-y-1.5 lg:sticky lg:top-6 lg:self-start">
          <Label>
            Receipt
            <span className="ml-1.5 font-normal text-muted-foreground">
              optional
            </span>
          </Label>

          {receiptKey ? (
            <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Paperclip className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{receiptName}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setReceiptKey(null);
                  setReceiptName(null);
                }}
                className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
                aria-label="Remove receipt"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted/40">
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Paperclip className="size-4" />
              )}
              {uploading ? "Uploading…" : "Attach a photo or PDF"}
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                disabled={uploading}
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
          )}
        </div>
      </div>

      <div className="max-w-2xl">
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
    </div>
  );
}
