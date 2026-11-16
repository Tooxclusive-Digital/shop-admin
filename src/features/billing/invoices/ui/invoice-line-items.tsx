/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { EDGE } from "@/shared/config/section-edges";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { minorToMajor } from "../schema/invoice.schema";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useUpdateInvoiceLine } from "../hooks/use-invoices";
import { useDebounceCallback } from "@/shared/hooks/use-debounce";

type DraftEdit = {
  taxId?: string | null;
};

export function InvoiceLineItemsTable({
  invoiceId,
  inv,
  lines,
  taxes,
  isDraft,
  canEdit = true,
}: {
  invoiceId: string;
  inv: any;
  lines: any[];
  taxes: any[];
  isDraft: boolean;
  canEdit?: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const updateLine = useUpdateInvoiceLine(session, axios);
  const editable = isDraft && canEdit;
  const { money } = useFormatMoney();

  const [draftEdits, setDraftEdits] = useState<Record<string, DraftEdit>>({});

  const lineById = useMemo(() => {
    const m = new Map<string, any>();
    for (const l of lines) m.set(l.id, l);
    return m;
  }, [lines]);

  const { debounced: debouncedSaveLine } = useDebounceCallback(
    async (lineId: string, payload: { taxId?: string | null }) => {
      const line = lineById.get(lineId);
      if (!line) return;
      if (line.meta?.kind === "shipping") return;

      await updateLine.mutateAsync({
        invoiceId,
        lineId,
        input: payload,
      });
    },
    500,
  );

  const sortedLines = useMemo(
    () => lines.slice().sort((a, b) => a.position - b.position),
    [lines],
  );

  const renderTaxCell = (l: any, fullWidth = false) => {
    const isShipping = l.meta?.kind === "shipping";
    const edit = draftEdits[l.id] ?? {};
    const taxId = isShipping ? null : (edit.taxId ?? l.taxId ?? null);

    if (isShipping) {
      return <span className="text-sm text-muted-foreground">—</span>;
    }

    if (!editable) {
      return (
        <span className="text-sm text-muted-foreground">
          {taxes.find((t: any) => t.id === taxId)?.name ?? "No tax"}
        </span>
      );
    }

    return (
      <Select
        value={taxId ?? "none"}
        onValueChange={(val) => {
          const nextTaxId = val === "none" ? null : val;
          setDraftEdits((s) => ({
            ...s,
            [l.id]: { ...s[l.id], taxId: nextTaxId },
          }));
          debouncedSaveLine(l.id, { taxId: nextTaxId });
        }}
      >
        <SelectTrigger className={`h-9 bg-card ${fullWidth ? "w-full" : ""}`}>
          <SelectValue placeholder="No tax" />
        </SelectTrigger>
        <SelectContent className="bg-card">
          <SelectItem value="none">No tax</SelectItem>
          {taxes.map((t: any) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name} ({(t.rateBps / 100).toFixed(2)}%)
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  return (
    <div className="space-y-4">
      {/* Desktop — boxed like the quote page's item table */}
      <div className={`hidden overflow-hidden rounded-md border md:block ${EDGE.stock}`}>
        <div className="border-b bg-muted/40 px-4 py-3">
          <h3 className="text-base font-semibold">
            Items
            <span className="ml-2 font-normal text-muted-foreground">
              {sortedLines.length}
            </span>
          </h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="text-xs uppercase tracking-wide [&>th]:font-semibold [&>th]:text-muted-foreground [&>th:not(:last-child)]:border-r">
              <TableHead className="w-[46%] px-4">Item Details</TableHead>
              <TableHead className="w-[12%]">Quantity</TableHead>
              <TableHead className="w-[18%] text-right">Rate</TableHead>
              <TableHead className="w-[14%]">Tax</TableHead>
              <TableHead className="w-[10%] px-4 text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {sortedLines.map((l) => {
              const isShipping = l.meta?.kind === "shipping";
              const quantity = Number(l.quantity ?? 1);

              return (
                <TableRow
                  key={l.id}
                  className={`[&>td:not(:last-child)]:border-r ${isShipping ? "bg-muted/30" : ""}`}
                >
                  <TableCell className="px-4">
                    <div className="text-sm font-medium leading-snug">
                      {l.description}
                    </div>
                  </TableCell>

                  <TableCell>
                    <span className="text-sm">{quantity}</span>
                  </TableCell>

                  <TableCell className="text-right tabular-nums">
                    <span className="text-sm">
                      {money(
                        minorToMajor(Number(l.unitPriceMinor ?? 0)),
                        inv.currency,
                      )}
                    </span>
                  </TableCell>

                  <TableCell>{renderTaxCell(l)}</TableCell>

                  <TableCell className="px-4 text-right tabular-nums">
                    <div className="font-medium">
                      {money(
                        minorToMajor(Number(l.lineTotalMinor ?? 0)),
                        inv.currency,
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile */}
      <div className={`md:hidden rounded-lg border divide-y ${EDGE.stock}`}>
        {sortedLines.map((l) => {
          const isShipping = l.meta?.kind === "shipping";
          const quantity = Number(l.quantity ?? 1);

          return (
            <div
              key={l.id}
              className={`p-4 space-y-3 ${isShipping ? "bg-muted/30" : ""}`}
            >
              {/* Title + amount */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-snug">
                    {l.description}
                  </div>
                  {isShipping && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      Shipping
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-sm font-semibold whitespace-nowrap">
                  {money(
                    minorToMajor(Number(l.lineTotalMinor ?? 0)),
                    inv.currency,
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">Quantity</div>
                  <div className="text-sm font-medium">{quantity}</div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">Rate</div>
                  <div className="text-sm font-medium">
                    {money(
                      minorToMajor(Number(l.unitPriceMinor ?? 0)),
                      inv.currency,
                    )}
                  </div>
                </div>

                <div className="col-span-2 space-y-1">
                  <div className="text-xs text-muted-foreground">Tax</div>
                  {renderTaxCell(l, true)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Totals */}
      <div className="flex justify-end pt-2">
        <div className="w-full space-y-3 rounded-lg bg-muted/40 p-3 text-sm tabular-nums sm:p-4 md:w-[420px]">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Sub Total</span>
            <span className="whitespace-nowrap font-medium">
              {money(minorToMajor(inv.subtotalMinor), inv.currency)}
            </span>
          </div>

          {Number(inv.discountMinor ?? 0) > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Discount</span>
              <span className="whitespace-nowrap font-medium">
                -{money(minorToMajor(inv.discountMinor), inv.currency)}
              </span>
            </div>
          )}

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Tax</span>
            <span className="whitespace-nowrap font-medium">
              {money(minorToMajor(inv.taxMinor), inv.currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-t-2 border-foreground/80 pt-3 text-lg font-semibold">
            <span>Total ({inv.currency})</span>
            <span className="whitespace-nowrap">
              {money(minorToMajor(inv.totalMinor), inv.currency)}
            </span>
          </div>

          <div className="flex justify-between gap-4 border-t pt-3">
            <span className="text-muted-foreground">Balance Due</span>
            <span className="whitespace-nowrap font-semibold">
              {money(minorToMajor(inv.balanceMinor), inv.currency)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
