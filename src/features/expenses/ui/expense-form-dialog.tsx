"use client";

import { useEffect, useState } from "react";
import { Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { useFormatMoney } from "@/shared/utils/format-money";

import { uploadReceipt } from "../api/expenses.api";
import { useExpenseLookups } from "../hooks/use-expenses";
import type { Expense, ExpenseInput } from "../types/expense.type";
import { CreateCombobox } from "./create-combobox";

/** Today as YYYY-MM-DD, in the browser's own timezone — a merchant
 *  recording today's spending should not see yesterday because UTC has
 *  not caught up. */
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function ExpenseFormDialog({
  open,
  expense,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  /** Null when recording a new one. */
  expense: Expense | null;
  onClose: () => void;
  onSubmit: (values: ExpenseInput) => Promise<unknown>;
  isSubmitting?: boolean;
}) {
  const axios = useAxiosAuth();
  const { symbol } = useFormatMoney();
  const { categories, suppliers, createCategory, createSupplier } =
    useExpenseLookups();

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
    if (!open) return;
    setError(null);
    setUploading(false);

    if (expense) {
      setSpentAt(expense.spentAt);
      setAmount(expense.amount);
      setCategoryId(expense.categoryId);
      setSupplierId(expense.supplierId);
      setNote(expense.note ?? "");
      setReceiptKey(expense.receiptKey);
      setReceiptName(expense.receiptKey ? "Receipt attached" : null);
    } else {
      setSpentAt(today());
      setAmount("");
      setCategoryId(null);
      setSupplierId(null);
      setNote("");
      setReceiptKey(null);
      setReceiptName(null);
    }
  }, [open, expense]);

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

  const save = async () => {
    // Validated here rather than by a schema: three fields, and the
    // messages are more useful pointing at the specific one.
    if (!spentAt) return setError("Pick the date it was spent");
    if (!amount.trim() || Number(amount) <= 0) {
      return setError("Enter an amount greater than zero");
    }
    if (!categoryId) return setError("Choose a category");

    setError(null);
    await onSubmit({
      spentAt,
      amount: amount.trim(),
      categoryId,
      supplierId: supplierId ?? null,
      note: note.trim() ? note.trim() : null,
      receiptKey,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-xl tracking-tight">
            {expense ? "Edit expense" : "Record an expense"}
          </DialogTitle>
          <DialogDescription>
            What you spent, and what it was for.
          </DialogDescription>
        </DialogHeader>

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
              createLabel="Create"
              emptyLabel="Type a name to create your first category."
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
              createLabel="Create"
              emptyLabel="Type a name to add a supplier."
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

          <div className="space-y-1.5">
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

          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 border-t pt-4 sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={save}
            disabled={isSubmitting || uploading}
            isLoading={isSubmitting}
          >
            {expense ? "Save changes" : "Record expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
