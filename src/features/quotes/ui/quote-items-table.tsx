"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { Plus, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetTaxes } from "@/features/settings/tax-settings/hooks/use-taxes";
import type { QuoteItem, Quote } from "../types/quote.type";
import {
  useAddQuoteItems,
  useUpdateQuoteItems,
  useRemoveQuoteItems,
  useUpdateQuotePricing,
} from "../hooks/use-quotes";
import { VariantPickerSheet, PickedItem } from "@/shared/ui/variant-picker-sheet";
import { cn } from "@/lib/utils";
import { REVEAL_ON_HOVER } from "@/shared/config/reveal-on-hover";
import { AddQuoteCustomItemModal } from "./add-quote-custom-item-modal";

/**
 * The variant under a line's name, unless the name already ends with it.
 * Lines are named "All season duvet - King", so a "King" under that says it
 * twice; older lines, named for the product alone, still show it.
 */
function variantLine(item: QuoteItem): string | null {
  const variant = item.variantSnapshot?.trim();
  if (!variant) return null;
  const name = (item.nameSnapshot ?? "").trim().toLowerCase();
  return name.endsWith(` - ${variant.toLowerCase()}`) ? null : variant;
}

// Local editable-cell debounce: commit on blur/Enter rather than on every
// keystroke, same convention as PaymentTermsEditor in quote-details.tsx —
// avoids firing a PATCH per character typed.
function EditableMoneyCell({
  value,
  onCommit,
  disabled,
  placeholder = "0",
  decimals = 0,
}: {
  value: number | null;
  onCommit: (next: number) => void;
  disabled?: boolean;
  placeholder?: string;
  /** Decimal places kept: none for naira, 2 for a percentage (2.5%). */
  decimals?: number;
}) {
  const [draft, setDraft] = React.useState(value === null ? "" : String(value));

  React.useEffect(() => {
    setDraft(value === null ? "" : String(value));
  }, [value]);

  const commit = () => {
    // Empty input means "clear it to zero" — not "revert to the last
    // saved value". Previously `!draft` treated a cleared field the same
    // as invalid input, so blurring an emptied Discount/Shipping/
    // Adjustment field silently snapped back to its old value instead of
    // actually committing 0.
    const effective = draft === "" ? 0 : Number(draft);
    if (!Number.isFinite(effective) || effective < 0) {
      setDraft(value === null ? "" : String(value));
      return;
    }
    const scale = 10 ** decimals;
    const next = decimals
      ? Math.round(effective * scale) / scale
      : Math.trunc(effective);
    if (next !== value) onCommit(next);
  };

  return (
    <Input
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      disabled={disabled}
      inputMode="decimal"
      className="h-8 text-right"
      placeholder={placeholder}
    />
  );
}

function EditableQtyCell({
  value,
  onCommit,
  disabled,
}: {
  value: number;
  onCommit: (next: number) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = React.useState(String(value));

  React.useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setDraft(String(value));
      return;
    }
    if (parsed !== value) onCommit(Math.trunc(parsed));
  };

  return (
    <Input
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      disabled={disabled}
      inputMode="numeric"
      className="h-8 w-20 text-center"
    />
  );
}

/** Matches the backend's cap on a line's description. */
const LINE_NOTE_MAX = 2000;

/**
 * A line's description, printed under it on the quote PDF. Plain text; a
 * line starting with "-" prints as a bullet. Saves on blur like the other
 * cells, and Escape puts it back. Keyed by the saved text from the parent,
 * so it starts fresh once a save comes back.
 */
function LineDescription({
  saved,
  canEdit,
  onSave,
}: {
  saved: string;
  canEdit: boolean;
  onSave: (note: string | null) => Promise<unknown>;
}) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(saved);
  // What was just saved, shown until the refetched quote brings it back.
  const [pending, setPending] = React.useState<string | null>(null);
  const shown = pending ?? saved;

  if (!canEdit) {
    return saved ? (
      <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">
        {saved}
      </p>
    ) : null;
  }

  const commit = () => {
    setEditing(false);
    const next = draft.trim();
    if (next === shown.trim()) return;
    setPending(next);
    onSave(next || null).catch((err) => {
      setPending(null);
      setDraft(saved);
      toast.error(getApiErrorMessage(err));
    });
  };

  if (editing) {
    return (
      <div className="mt-2 space-y-1">
        <Textarea
          autoFocus
          value={draft}
          maxLength={LINE_NOTE_MAX}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setDraft(shown);
              setEditing(false);
            }
          }}
          rows={Math.min(8, Math.max(3, draft.split("\n").length + 1))}
          placeholder={"e.g. What's included\n- Bath towel\n- Bathrobe"}
          className="text-xs"
          aria-label="Description"
        />
        <p className="text-[11px] text-muted-foreground">
          Printed under the item on the quote PDF. Start a line with - for a
          bullet.
        </p>
      </div>
    );
  }

  if (shown) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(shown);
          setEditing(true);
        }}
        className="mt-1 block w-full whitespace-pre-line rounded-sm text-left text-xs text-muted-foreground hover:text-foreground"
        title="Edit description"
      >
        {shown}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft("");
        setEditing(true);
      }}
      className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
    >
      <Plus className="h-3 w-3" aria-hidden />
      Add description
    </button>
  );
}

type Props = {
  quote: Quote;
  items: QuoteItem[];
  canEdit: boolean;
  /** Shown to the left of the totals, e.g. notes. */
  footer?: React.ReactNode;
};

// The editable rows of the totals panel: label | input | amount on one line
// from sm up; on a phone the amount stays beside the label and the input
// takes the next line.
const EDIT_ROW =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]";
const EDIT_CONTROL = "col-span-2 flex items-center gap-2 sm:col-span-1";
const EDIT_AMOUNT =
  "col-start-2 row-start-1 shrink-0 whitespace-nowrap text-right font-medium sm:col-start-3 sm:min-w-32";

export function QuoteItemsTable({ quote, items, canEdit, footer }: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const { money } = useFormatMoney();
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [customItemOpen, setCustomItemOpen] = React.useState(false);

  const { data: taxes = [] } = useGetTaxes(
    { active: true, storeId: activeStoreId },
    session,
    axios,
  );

  const addItems = useAddQuoteItems(session, axios);
  const updateItems = useUpdateQuoteItems(session, axios);
  const removeItems = useRemoveQuoteItems(session, axios);
  const updatePricing = useUpdateQuotePricing(session, axios);

  const saveNote = (itemId: string) => (note: string | null) =>
    updateItems.mutateAsync({
      quoteId: quote.id,
      items: [{ itemId, note }],
    });

  // The active store's currency is the source of truth for display — a
  // quote's own `currency` column can be stale (e.g. GBP default schema
  // value from before the store's real currency was set), so don't let it
  // override what the store actually transacts in.
  const currency = activeStoreCurrency ?? quote.currency ?? "NGN";

  // Discount input mode: whichever the quote currently has set wins on
  // load; user can still type into either field, which clears the other
  // server-side (see updateQuotePricing).
  const [discountMode, setDiscountMode] = React.useState<"percent" | "flat">(
    Number(quote.discountPercent ?? 0) > 0 ? "percent" : "flat",
  );

  const lineSubtotalMinor = Number(quote.subtotalMinor ?? 0);

  // No client-side preview math — Discount/Shipping/Adjustment/Tax/Total
  // all read straight from the server's committed quote fields, same as
  // Qty→Amount already does (the number updates promptly on commit via
  // the mutation's refetch, not per-keystroke). A client-side re-derivation
  // of the backend's discount-ratio-on-tax formula previously drifted out
  // of sync with recalcQuoteTotalsTx and produced wrong numbers.
  const discountAppliedMinor = Number(quote.discountMinor ?? 0);

  const [addItemsError, setAddItemsError] = React.useState<string | null>(null);

  const handleAddItems = async (picked: PickedItem[]) => {
    setAddItemsError(null);
    try {
      await addItems.mutateAsync({
        quoteId: quote.id,
        items: picked.map((p) => ({ variantId: p.variantId, quantity: p.quantity })),
      });
      setPickerOpen(false);
    } catch (e) {
      setAddItemsError(e instanceof Error ? e.message : "Failed to add items");
    }
  };

  return (
    <section className="space-y-4">
      {/* Laid out like a Zoho estimate: a boxed table with its own header
          band, and the add buttons underneath it. */}
      <div className="overflow-hidden rounded-md border">
      <div className="border-b bg-muted/40 px-4 py-3">
        <h3 className="text-base font-semibold">
          Items
          <span className="ml-2 font-normal text-muted-foreground">
            {items.length}
          </span>
        </h3>
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-6 text-center text-sm text-muted-foreground">
          No items yet. Add a row to start pricing this quote.
        </div>
      ) : (
        <>
          {/* Desktop: real table — unchanged. */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b text-xs font-semibold uppercase tracking-wide text-muted-foreground [&>th:not(:last-child)]:border-r">
                  <th className="px-4 py-2.5 text-left">Item Details</th>
                  <th className="px-2 py-2.5 text-center w-24">Quantity</th>
                  <th className="px-2 py-2.5 text-right w-32">Rate</th>
                  <th className="px-2 py-2.5 text-left w-40">Tax</th>
                  <th className="px-4 py-2.5 text-right w-32">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((item) => {
                  const hasPrice =
                    item.unitPriceMinor !== null && item.unitPriceMinor !== undefined;
                  const isCustom = !item.productId && !item.variantId;

                  return (
                    <tr key={item.id} className="group align-middle [&>td:not(:last-child)]:border-r">
                      <td className="px-4 py-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="font-medium">
                              {item.nameSnapshot}
                              {isCustom && (
                                <span className="ml-2 align-middle text-[11px] font-medium text-muted-foreground border rounded px-1 py-0.5">
                                  Custom
                                </span>
                              )}
                            </div>
                            {variantLine(item) && (
                              <div className="text-xs text-muted-foreground">
                                {variantLine(item)}
                              </div>
                            )}
                            {item.dimensions && (
                              <div className="text-[11px] text-muted-foreground">
                                {item.dimensions}
                              </div>
                            )}
                            <LineDescription
                              key={`${item.id}:${item.lineNote ?? ""}`}
                              saved={item.lineNote ?? ""}
                              canEdit={canEdit}
                              onSave={saveNote(item.id)}
                            />
                          </div>
                          {canEdit && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className={cn(
                                "size-5 shrink-0 text-muted-foreground hover:text-destructive any-pointer-coarse:size-8",
                                REVEAL_ON_HOVER,
                              )}
                              aria-label={`Remove ${item.nameSnapshot}`}
                              disabled={removeItems.isPending}
                              onClick={() =>
                                removeItems.mutate({
                                  quoteId: quote.id,
                                  itemIds: [item.id],
                                })
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <EditableQtyCell
                          value={item.quantity}
                          disabled={!canEdit || updateItems.isPending}
                          onCommit={(quantity) =>
                            updateItems.mutate({
                              quoteId: quote.id,
                              items: [{ itemId: item.id, quantity }],
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-2">
                        {canEdit ? (
                          <EditableMoneyCell
                            value={hasPrice ? Number(item.unitPriceMinor) : null}
                            disabled={updateItems.isPending}
                            placeholder="Set price"
                            onCommit={(unitPriceMinor) =>
                              updateItems.mutate({
                                quoteId: quote.id,
                                items: [{ itemId: item.id, unitPriceMinor }],
                              })
                            }
                          />
                        ) : (
                          <div className="text-right">
                            {hasPrice ? money(Number(item.unitPriceMinor), currency) : "—"}
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2">
                        {canEdit ? (
                          <Select
                            value={item.taxId ?? "none"}
                            disabled={updateItems.isPending}
                            onValueChange={(v) =>
                              updateItems.mutate({
                                quoteId: quote.id,
                                items: [
                                  { itemId: item.id, taxId: v === "none" ? null : v },
                                ],
                              })
                            }
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue placeholder="Select a tax" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No tax</SelectItem>
                              {taxes.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  {t.name} ({(t.rateBps / 100).toFixed(2)}%)
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            {item.taxName ?? "—"}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right font-medium">
                        {/* Pre-tax (Qty × Rate less any per-line discount) —
                            matches Sub Total below, which is also pre-tax.
                            Tax is shown as its own line in the totals panel,
                            not folded into this column. */}
                        {hasPrice ? money(item.lineNetMinor, currency) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile: stacked editable cards — same fields, one per line,
              full-width inputs instead of cramped table cells reached via
              horizontal scroll. */}
          <div className="space-y-3 md:hidden">
            {items.map((item) => {
              const hasPrice =
                item.unitPriceMinor !== null && item.unitPriceMinor !== undefined;
              const isCustom = !item.productId && !item.variantId;

              return (
                <div key={item.id} className="rounded-lg border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {item.nameSnapshot}
                        {isCustom && (
                          <span className="ml-2 align-middle text-[11px] font-medium text-muted-foreground border rounded px-1 py-0.5">
                            Custom
                          </span>
                        )}
                      </div>
                      {variantLine(item) && (
                        <div className="truncate text-xs text-muted-foreground">
                          {variantLine(item)}
                        </div>
                      )}
                      {item.dimensions && (
                        <div className="truncate text-[11px] text-muted-foreground">
                          {item.dimensions}
                        </div>
                      )}
                      <LineDescription
                        key={`${item.id}:${item.lineNote ?? ""}`}
                        saved={item.lineNote ?? ""}
                        canEdit={canEdit}
                        onSave={saveNote(item.id)}
                      />
                    </div>
                    {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                        disabled={removeItems.isPending}
                        onClick={() =>
                          removeItems.mutate({
                            quoteId: quote.id,
                            itemIds: [item.id],
                          })
                        }
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <div className="mb-1 text-xs text-muted-foreground">Qty</div>
                      <EditableQtyCell
                        value={item.quantity}
                        disabled={!canEdit || updateItems.isPending}
                        onCommit={(quantity) =>
                          updateItems.mutate({
                            quoteId: quote.id,
                            items: [{ itemId: item.id, quantity }],
                          })
                        }
                      />
                    </div>
                    <div>
                      <div className="mb-1 text-xs text-muted-foreground">Rate</div>
                      {canEdit ? (
                        <EditableMoneyCell
                          value={hasPrice ? Number(item.unitPriceMinor) : null}
                          disabled={updateItems.isPending}
                          placeholder="Set price"
                          onCommit={(unitPriceMinor) =>
                            updateItems.mutate({
                              quoteId: quote.id,
                              items: [{ itemId: item.id, unitPriceMinor }],
                            })
                          }
                        />
                      ) : (
                        <div className="text-sm font-medium">
                          {hasPrice ? money(Number(item.unitPriceMinor), currency) : "—"}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="mb-1 text-xs text-muted-foreground">Tax</div>
                    {canEdit ? (
                      <Select
                        value={item.taxId ?? "none"}
                        disabled={updateItems.isPending}
                        onValueChange={(v) =>
                          updateItems.mutate({
                            quoteId: quote.id,
                            items: [
                              { itemId: item.id, taxId: v === "none" ? null : v },
                            ],
                          })
                        }
                      >
                        <SelectTrigger className="h-9 w-full">
                          <SelectValue placeholder="Select a tax" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No tax</SelectItem>
                          {taxes.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name} ({(t.rateBps / 100).toFixed(2)}%)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        {item.taxName ?? "—"}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t pt-3">
                    <span className="text-xs text-muted-foreground">Amount</span>
                    <span className="font-medium">
                      {hasPrice ? money(item.lineNetMinor, currency) : "—"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      </div>

      {canEdit && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
            <Plus className="text-primary" />
            Add New Row
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => setCustomItemOpen(true)}>
            <Plus className="text-primary" />
            Add Custom Item
          </Button>
        </div>
      )}

      {/* Totals panel — its own wider block below the table (max-w-xl), so
          the label+edit-controls on the left and the numbers on the right
          both get real room, instead of being squeezed into the table's
          narrow Tax/Amount column widths. As on a Zoho estimate, whatever the
          page passes as `footer` sits to its left. */}
      <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_minmax(0,36rem)]">
        <div className="space-y-6">{footer}</div>
        <div className="w-full min-w-0 space-y-3 rounded-lg bg-muted/40 p-3 text-sm tabular-nums sm:p-4">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Sub Total</span>
            <span className="shrink-0 whitespace-nowrap text-right font-medium sm:min-w-32">
              {money(quote.subtotalMinor, currency)}
            </span>
          </div>

          {/* Discount, Shipping and Adjustment share one grid (label | input |
              amount) so their inputs line up in a column. On a phone the
              input drops to its own line under the label. */}
          <div className={EDIT_ROW}>
            <div className="sm:col-start-1">
              <div className="text-muted-foreground">Discount</div>
              {/* Zoho-style "(Applied On X)" — shows what base the % or
                  flat amount is being calculated against. */}
              <div className="text-xs text-muted-foreground">
                (Applied On {money(lineSubtotalMinor, currency)})
              </div>
            </div>
            {canEdit && (
              <div className={EDIT_CONTROL}>
                <div className="w-28">
                  <EditableMoneyCell
                    value={
                      discountMode === "percent"
                        ? Number(quote.discountPercent ?? 0) || null
                        : Number(quote.discountMinor ?? 0) || null
                    }
                    decimals={discountMode === "percent" ? 2 : 0}
                    disabled={updatePricing.isPending}
                    onCommit={(next) =>
                      updatePricing.mutate(
                        discountMode === "percent"
                          ? { quoteId: quote.id, discountPercent: next }
                          : { quoteId: quote.id, discountMinor: next },
                      )
                    }
                  />
                </div>
                <Select
                  value={discountMode}
                  onValueChange={(v) => setDiscountMode(v as "percent" | "flat")}
                >
                  {/* Same height as the money input beside it (h-10). */}
                  <SelectTrigger className="w-24 data-[size=sm]:h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">%</SelectItem>
                    <SelectItem value="flat">{currency}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <span className={EDIT_AMOUNT}>
              {discountAppliedMinor > 0
                ? `-${money(discountAppliedMinor, currency)}`
                : money(0, currency)}
            </span>
          </div>

          <div className={EDIT_ROW}>
            <span className="text-muted-foreground sm:col-start-1">
              Shipping
            </span>
            {canEdit && (
              <div className={EDIT_CONTROL}>
                <div className="w-28">
                  <EditableMoneyCell
                    value={Number(quote.shippingMinor ?? 0) || null}
                    disabled={updatePricing.isPending}
                    onCommit={(shippingMinor) =>
                      updatePricing.mutate({ quoteId: quote.id, shippingMinor })
                    }
                  />
                </div>
              </div>
            )}
            <span className={EDIT_AMOUNT}>
              {money(Number(quote.shippingMinor ?? 0), currency)}
            </span>
          </div>

          <div className={EDIT_ROW}>
            <span className="text-muted-foreground sm:col-start-1">
              Adjustment
            </span>
            {canEdit && (
              <div className={EDIT_CONTROL}>
                <div className="w-28">
                  <EditableMoneyCell
                    value={Number(quote.adjustmentMinor ?? 0) || null}
                    disabled={updatePricing.isPending}
                    onCommit={(adjustmentMinor) =>
                      updatePricing.mutate({ quoteId: quote.id, adjustmentMinor })
                    }
                  />
                </div>
              </div>
            )}
            <span className={EDIT_AMOUNT}>
              {money(Number(quote.adjustmentMinor ?? 0), currency)}
            </span>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <span className="text-muted-foreground">Tax</span>
            <span className="shrink-0 whitespace-nowrap text-right font-medium sm:min-w-32">
              {money(Number(quote.taxMinor ?? 0), currency)}
            </span>
          </div>

          <div className="flex items-center justify-between border-t-2 border-foreground/80 pt-3 text-lg font-semibold">
            <span>Total ({currency})</span>
            <span className="shrink-0 whitespace-nowrap text-right sm:min-w-32">
              {money(Number(quote.totalMinor ?? 0), currency)}
            </span>
          </div>
        </div>
      </div>

      <VariantPickerSheet
        storeId={activeStoreId}
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add items to quote"
        description="Select variants and quantities to add to this quote."
        requireStock={false}
        isSubmitting={addItems.isPending}
        submitLabel="Add"
        error={addItemsError}
        onSubmit={handleAddItems}
      />

      <AddQuoteCustomItemModal
        open={customItemOpen}
        onClose={() => setCustomItemOpen(false)}
        quoteId={quote.id}
        currency={currency}
      />
    </section>
  );
}
