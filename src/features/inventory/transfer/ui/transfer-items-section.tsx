"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import {
  VariantPickerSheet,
  type PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import { shortfallOf, useTransferAbilities } from "../hooks/use-transfer-steps";
import type { TransferDetail } from "../types/transfer.type";

type Item = TransferDetail["items"][number];

/** A line as it's being edited: the server's line, or one just added. */
type DraftLine = {
  productVariantId: string;
  quantity: string;
  productId?: string | null;
  productName?: string | null;
  variantTitle?: string | null;
  sku?: string | null;
};

type StockError = {
  productVariantId: string;
  available: number;
  shortage: number;
  label?: string | null;
  productName?: string | null;
};

const toDraft = (items: Item[]): DraftLine[] =>
  items.map((it) => ({
    productVariantId: it.productVariantId,
    quantity: String(it.quantity),
    productId: it.productId,
    productName: it.productName,
    variantTitle: it.variantTitle,
    sku: it.sku,
  }));

const sameLines = (a: DraftLine[], b: DraftLine[]) =>
  a.length === b.length &&
  a.every(
    (l, i) =>
      l.productVariantId === b[i].productVariantId &&
      Number(l.quantity) === Number(b[i].quantity),
  );

/**
 * The transfer's items. While it's still a request or a draft, whoever
 * can edit it changes quantities, removes lines and adds items right
 * here; a save bar appears once something has changed. Past the draft,
 * each line says what was sent, what arrived and what's still short.
 */
export function TransferItemsSection({
  transfer,
}: {
  transfer: TransferDetail;
}) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { activeStoreId } = useStoreScope();
  const can = useTransferAbilities(transfer);

  const items = transfer.items ?? [];
  // null until the first change: until then the lines are the server's,
  // so a refetch (someone else's edit) shows straight away.
  const [draft, setDraft] = useState<DraftLine[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stockErrors, setStockErrors] = useState<StockError[]>([]);

  const serverLines = toDraft(items);
  const lines = draft ?? serverLines;
  const dirty = draft !== null && !sameLines(draft, serverLines);
  const moving = !["requested", "pending"].includes(transfer.status);
  const units = lines.reduce((n, l) => n + (Number(l.quantity) || 0), 0);

  const change = (fn: (prev: DraftLine[]) => DraftLine[]) => {
    setDraft((prev) => fn(prev ?? serverLines));
    setError(null);
  };
  const setQuantity = (variantId: string, quantity: string) =>
    change((prev) =>
      prev.map((l) =>
        l.productVariantId === variantId ? { ...l, quantity } : l,
      ),
    );
  const remove = (variantId: string) =>
    change((prev) => prev.filter((l) => l.productVariantId !== variantId));

  const addPicked = (picked: PickedItem[]) => {
    change((prev) => {
      const next = [...prev];
      for (const p of picked) {
        const i = next.findIndex((l) => l.productVariantId === p.variantId);
        if (i >= 0) {
          next[i] = {
            ...next[i],
            quantity: String((Number(next[i].quantity) || 0) + p.quantity),
          };
        } else {
          next.push({
            productVariantId: p.variantId,
            quantity: String(p.quantity),
            productName: p.productName ?? null,
            variantTitle: p.title ?? null,
            sku: p.sku ?? null,
          });
        }
      }
      return next;
    });
    setPickerOpen(false);
  };

  const discard = () => {
    setDraft(null);
    setError(null);
    setStockErrors([]);
  };

  const save = async () => {
    const cleaned = lines
      .map((l) => ({
        productVariantId: l.productVariantId,
        quantity: Math.floor(Number(l.quantity) || 0),
      }))
      .filter((l) => l.quantity > 0);
    if (!cleaned.length) {
      setError(
        transfer.status === "requested"
          ? "A request needs at least one item. To drop it, cancel the request."
          : "A transfer needs at least one item. To drop it, cancel the transfer.",
      );
      return;
    }

    setSaving(true);
    setError(null);
    setStockErrors([]);
    try {
      await axios.patch(`/api/inventory/transfers/${transfer.id}/items`, {
        items: cleaned,
      });
      await queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setDraft(null);
      toast.success("Items saved");
    } catch (err) {
      const data = (
        err as {
          response?: {
            data?: {
              errors?: StockError[];
              message?: string;
              error?: { message?: string };
            };
          };
        }
      )?.response?.data;
      if (data?.errors?.length) {
        setStockErrors(data.errors);
      } else {
        setError(
          data?.error?.message ?? data?.message ?? "Couldn't save the items.",
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const stockErrorFor = (variantId: string) =>
    stockErrors.find((e) => e.productVariantId === variantId);

  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h3 className="text-sm sm:text-base font-semibold">
          Items <span className="text-muted-foreground">({lines.length})</span>
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">
            {units} unit{units !== 1 ? "s" : ""}
          </span>
          {can.edit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPickerOpen(true)}
              disabled={saving}
            >
              <Plus className="size-3.5" />
              Add item
            </Button>
          )}
        </div>
      </div>

      <div className="divide-y">
        {lines.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">
            {can.edit
              ? "No items left. Add one, or discard your changes."
              : "No items on this transfer."}
          </div>
        ) : (
          lines.map((line) => {
            const name = line.productName ?? "Deleted product";
            const stockError = stockErrorFor(line.productVariantId);
            const serverLine = items.find(
              (it) => it.productVariantId === line.productVariantId,
            );
            return (
              <div
                key={line.productVariantId}
                className="flex items-start justify-between gap-4 px-4 py-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-medium wrap-break-word">
                    {line.productId ? (
                      <Link
                        href={`/products/${line.productId}`}
                        className="hover:underline"
                      >
                        {name}
                      </Link>
                    ) : (
                      name
                    )}
                  </div>
                  {line.variantTitle &&
                    line.variantTitle !== "Default Title" && (
                      <div className="text-xs text-muted-foreground">
                        {line.variantTitle}
                      </div>
                    )}
                  {line.sku && (
                    <div className="text-xs text-muted-foreground">
                      SKU: {line.sku}
                    </div>
                  )}
                  {stockError && (
                    <div className="text-xs text-destructive">
                      Only {stockError.available} available at{" "}
                      {transfer.fromLocationName ?? "the origin"}, short by{" "}
                      {stockError.shortage}
                    </div>
                  )}
                </div>

                {can.edit ? (
                  <QuantityStepper
                    value={line.quantity}
                    onChange={(q) => setQuantity(line.productVariantId, q)}
                    onRemove={() => remove(line.productVariantId)}
                    label={name}
                    invalid={!!stockError}
                    disabled={saving}
                  />
                ) : (
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold tabular-nums">
                      × {line.quantity}
                    </div>
                    {moving && serverLine && <LineProgress line={serverLine} />}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {can.edit && dirty && (
        <FormActionBar>
          <Button type="button" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save items"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={discard}
            disabled={saving}
          >
            Discard
          </Button>
          {error ? (
            <span className="text-sm text-destructive">{error}</span>
          ) : stockErrors.length > 0 ? (
            <span className="text-sm text-destructive">
              Not enough stock for {stockErrors.length} item
              {stockErrors.length !== 1 ? "s" : ""}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">
              Unsaved changes
            </span>
          )}
        </FormActionBar>
      )}

      {can.edit && (
        <VariantPickerSheet
          storeId={activeStoreId}
          locationId={transfer.fromLocationId}
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          title={
            transfer.status === "requested"
              ? "Add items to request"
              : "Add transfer items"
          }
          description={`Stock shown is what's available at ${transfer.fromLocationName ?? "the origin"}.`}
          requireStock={false}
          disableOutOfStock
          submitLabel="Add"
          onSubmit={addPicked}
        />
      )}
    </section>
  );
}

/** − quantity + and remove, for a line that can still change. */
function QuantityStepper({
  value,
  onChange,
  onRemove,
  label,
  invalid,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onRemove: () => void;
  label: string;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const n = Number(value) || 0;
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8"
        onClick={() => onChange(String(Math.max(1, n - 1)))}
        disabled={disabled || n <= 1}
        aria-label={`One fewer: ${label}`}
      >
        <Minus className="size-3.5" />
      </Button>
      <Input
        type="number"
        inputMode="numeric"
        min={1}
        step={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 w-16 px-1 text-center tabular-nums",
          invalid && "border-destructive text-destructive",
        )}
        disabled={disabled}
        aria-label={`Quantity: ${label}`}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8"
        onClick={() => onChange(String(n + 1))}
        disabled={disabled}
        aria-label={`One more: ${label}`}
      >
        <Plus className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:text-destructive"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${label}`}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

/** Sent, received, damaged and short, for a line past the draft. */
function LineProgress({ line }: { line: Item }) {
  const sent = line.quantityDispatched ?? 0;
  const received = line.quantityReceived ?? 0;
  const damaged = line.quantityDamaged ?? 0;
  const writtenOff = line.quantityWrittenOff ?? 0;
  const returned = line.quantityReturned ?? 0;
  const short = shortfallOf(line);
  const parts = [
    sent !== line.quantity ? `${sent} sent` : null,
    `${received} received`,
    damaged ? `${damaged} damaged` : null,
    writtenOff ? `${writtenOff} written off` : null,
    returned ? `${returned} returned` : null,
    short ? `${short} short` : null,
  ].filter(Boolean);
  return (
    <div className="text-xs text-muted-foreground tabular-nums">
      {parts.join(" · ")}
    </div>
  );
}
