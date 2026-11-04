/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
// features/inventory/transfer/ui/edit-transfer-items-client.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { toast } from "sonner";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  VariantPickerSheet,
  PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import { useGetTransfer } from "../hooks/use-transfers";
import { useQueryClient } from "@tanstack/react-query";
import type { TransferListItem } from "../types/transfer.type";
import { BackButton } from "@/shared/ui/back-button";
import { TransferLineRow, type TransferLine } from "./transfer-line-row";

type StockError = {
  productVariantId: string;
  requested: number;
  available: number;
  shortage: number;
  productName?: string | null;
  variantTitle?: string | null;
  sku?: string | null;
  label?: string | null;
};

type Line = TransferLine;

// A fixed destination, not router.back(): opened from a link or a new
// tab, history back would leave the admin entirely. The transfer's own
// page, where the edit shows up in its audit trail.
const transferHref = (id: string) => `/inventory/transfers/${id}`;

type Props = {
  transferId: string;
};

export function EditTransferItemsPage({ transferId }: Props) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const [lines, setLines] = useState<Line[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [stockErrors, setStockErrors] = useState<StockError[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const { data: transfer, isLoading } = useGetTransfer(
    transferId,
    session,
    axios,
  );

  const cachedTransfer = queryClient
    .getQueryData<TransferListItem[]>(["inventory", "transfers"])
    ?.find((t) => t.id === transferId);

  useEffect(() => {
    if (seeded) return;
    const source = cachedTransfer ?? transfer;
    if (!source?.items?.length) return;

    setLines(
      source.items.map((it) => ({
        productVariantId: it.productVariantId,
        quantity: String(it.quantity),
        productName: it.productName ?? null,
        variantTitle: it.variantTitle ?? null,
        sku: it.sku ?? null,
        isNew: false,
      })),
    );
    setSeeded(true);
  }, [transfer, cachedTransfer, seeded]);

  const setLine = (idx: number, patch: Partial<Line>) =>
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    );

  const removeLine = (idx: number) =>
    setLines((prev) => prev.filter((_, i) => i !== idx));

  const handlePickItems = (items: PickedItem[]) => {
    setLines((prev) => {
      const next = [...prev];
      for (const picked of items) {
        const existingIdx = next.findIndex(
          (l) => l.productVariantId === picked.variantId,
        );
        if (existingIdx >= 0) {
          const current = Number(next[existingIdx].quantity) || 0;
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: String(current + picked.quantity),
          };
        } else {
          next.push({
            productVariantId: picked.variantId,
            quantity: String(picked.quantity),
            productName: picked.productName ?? null,
            variantTitle: picked.title ?? null,
            sku: picked.sku ?? null,
            isNew: true,
          });
        }
      }
      return next;
    });
    setPickerOpen(false);
  };

  const errorVariantIds = new Set(stockErrors.map((e) => e.productVariantId));

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleaned = lines
      .filter((l) => l.productVariantId && Number(l.quantity) > 0)
      .map((l) => ({
        productVariantId: l.productVariantId,
        quantity: Number(l.quantity),
      }));

    if (!cleaned.length) {
      setSubmitError("At least one item is required.");
      return;
    }

    setSubmitError(null);
    setStockErrors([]);
    setIsSubmitting(true);

    try {
      await axios.patch(
        `/api/inventory/transfers/${transferId}/items`,
        { items: cleaned },
        {
          headers: {
            Authorization: `Bearer ${session?.backendTokens?.accessToken}`,
          },
        },
      );

      toast.success("Transfer items updated successfully.");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      router.push(transferHref(transferId));
    } catch (err: any) {
      const data = err?.response?.data;
      const errors = data?.errors;
      const msg =
        data?.error?.message ?? data?.message ?? "Something went wrong.";

      if (errors?.length) {
        setStockErrors(errors);
      } else {
        setSubmitError(msg);
        toast.error(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading && !cachedTransfer) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Loading transfer…
      </div>
    );
  }

  const meta = cachedTransfer ?? transfer;

  if (!meta) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Transfer not found.
      </div>
    );
  }

  const filledCount = lines.filter((l) => l.productVariantId).length;

  return (
    <div className="space-y-6 max-w-3xl">
      <BackButton href={transferHref(transferId)} label="Back to transfer" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Edit transfer items</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {meta.fromLocationName ?? meta.fromLocationId} →{" "}
            {meta.toLocationName ?? meta.toLocationId}
          </p>
          {meta.reference && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Ref: {meta.reference}
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="clean"
          onClick={() => setPickerOpen(true)}
          className="shrink-0"
        >
          + Add item
        </Button>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Column headers */}
        <div className="grid grid-cols-12 gap-2 px-1">
          <div className="md:col-span-9 col-span-6 text-xs text-muted-foreground">
            Variant
          </div>
          <div className="md:col-span-3 col-span-6 text-xs text-muted-foreground ml-3">
            Qty
          </div>
        </div>

        {/* Lines */}
        <div className="space-y-3">
          {lines.map((line, idx) => (
            <TransferLineRow
              key={idx}
              line={line}
              stockError={stockErrors.find(
                (e) => e.productVariantId === line.productVariantId,
              )}
              onQuantityChange={(quantity) => setLine(idx, { quantity })}
              onRemove={lines.length > 1 ? () => removeLine(idx) : undefined}
            />
          ))}
        </div>

        {/* Generic error */}
        {submitError && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 space-y-1">
            {submitError.split(" | ").map((line, i) => (
              <p key={i} className="text-xs text-red-600">
                {line.trim()}
              </p>
            ))}
          </div>
        )}
        {/* Stock error summary if multiple lines failed */}
        {stockErrors.length > 0 && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 space-y-1">
            <p className="text-sm font-medium text-red-700">
              Insufficient stock for {stockErrors.length} item
              {stockErrors.length !== 1 ? "s" : ""}
            </p>
            {stockErrors.map((e) => (
              <p key={e.productVariantId} className="text-xs text-red-600">
                <span className="font-medium">
                  {e.label ?? e.productName ?? e.productVariantId}
                </span>
                {e.sku ? (
                  <span className="text-red-400"> ({e.sku})</span>
                ) : null}
                : requested {e.requested}, only {e.available} available
              </p>
            ))}
          </div>
        )}

        {/* The count rides with the buttons rather than staying behind in
            a footer they left: it is what the merchant checks before
            saving, so it belongs beside Save. */}
        <FormActionBar>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(transferHref(transferId))}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <span className="text-sm text-muted-foreground">
            {filledCount} item{filledCount !== 1 ? "s" : ""}
          </span>
        </FormActionBar>
      </form>

      <VariantPickerSheet
        storeId={activeStoreId}
        locationId={meta.fromLocationId}
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add transfer items"
        description={`Stock shown is what's available at ${meta.fromLocationName ?? "the origin location"}.`}
        requireStock={false}
        disableOutOfStock
        submitLabel="Add"
        onSubmit={handlePickItems}
      />
    </div>
  );
}
