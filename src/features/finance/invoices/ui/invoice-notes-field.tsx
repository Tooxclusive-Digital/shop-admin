"use client";

import { useState } from "react";
import type { AxiosInstance } from "axios";
import { toast } from "sonner";
import { Textarea } from "@/shared/ui/textarea";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useUpdateInvoiceNotes } from "../hooks/use-invoices";

/**
 * The note printed under Notes on the invoice PDF, typed per invoice like
 * a quote's payment terms. Saves when the box loses focus. Left empty, the
 * PDF prints the store's note from Settings › Invoice template.
 *
 * Keyed by `${invoiceId}:${initialValue}` from the parent, so a saved
 * change seeds it fresh without an effect.
 */
export function InvoiceNotesField({
  invoiceId,
  initialValue,
  canEdit,
  axios,
}: {
  invoiceId: string;
  initialValue: string | null;
  canEdit: boolean;
  axios: AxiosInstance;
}) {
  const [notes, setNotes] = useState(initialValue ?? "");
  const update = useUpdateInvoiceNotes(axios);

  const save = () => {
    const next = notes.trim() || null;
    if (next === (initialValue ?? null)) return;
    update.mutate(
      { invoiceId, notes: next },
      {
        onSuccess: () => toast.success(next ? "Notes saved" : "Notes removed"),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-4">
        <div className="text-sm font-medium">Notes</div>
        <div className="text-xs text-muted-foreground">
          Printed on the invoice PDF
        </div>
      </div>
      {canEdit ? (
        <>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={save}
            disabled={update.isPending}
            maxLength={2000}
            placeholder="e.g. Delivery within 5 working days of payment"
            className="text-sm"
            rows={4}
          />
          <p className="text-xs text-muted-foreground">
            Leave empty to print your store&apos;s note from Settings ›
            Invoice template.
          </p>
        </>
      ) : (
        <div className="text-sm whitespace-pre-wrap">
          {initialValue || "—"}
        </div>
      )}
    </div>
  );
}
