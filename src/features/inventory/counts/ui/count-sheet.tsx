"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useGetInventoryOverview } from "@/features/inventory/core/hooks/use-inventory";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import Loading from "@/shared/ui/loading";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { useStockCountActions } from "../hooks/use-stock-counts";
import type { StockCountDetail } from "../types/stock-count.type";
import { signed } from "./stock-count-columns";

type View = "all" | "counted" | "not_counted" | "off";

/** One item on the sheet: what the system has here, and what's counted. */
type SheetItem = {
  variantId: string;
  name: string;
  variant: string | null;
  sku: string | null;
  barcode: string | null;
  onHand: number;
  held: number;
  notStocked: boolean;
};

/** "" clears the item; a whole number counts it; anything else is invalid. */
function parseCount(v: string): number | null | undefined {
  const t = v.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

function variantLabel(title: string | null) {
  return title && title !== "Default Title" ? title : null;
}

/**
 * An open count: every item at the location with what the system has, and
 * a box for what's on the shelf. Figures save as they're typed (a moment
 * after the last change), so a count can be taken over hours, or by
 * several people, and picked up again. Apply sets each counted item's
 * stock to its count; items left blank aren't touched.
 */
export function CountSheet({ count }: { count: StockCountDetail }) {
  const axios = useAxiosAuth();
  const { session } = useAuthPermissions();
  const actions = useStockCountActions();

  const { data: rows = [], isLoading } = useGetInventoryOverview(
    {
      storeId: count.storeId,
      locationId: count.locationId,
      limit: 1000,
      offset: 0,
    },
    session,
    axios,
  );

  const [edits, setEdits] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("all");
  const [confirm, setConfirm] = useState<"apply" | "cancel" | null>(null);
  const [busy, setBusy] = useState(false);

  // The location's items, plus anything counted that the list doesn't
  // have (an item archived since, say).
  const items = useMemo<SheetItem[]>(() => {
    const counted = new Set(count.lines.map((l) => l.productVariantId));
    const byId = new Map<string, SheetItem>();
    for (const r of rows) {
      // Archived and nothing here: nothing to count, unless it was.
      if (
        r.productStatus === "archived" &&
        r.onHand === 0 &&
        !counted.has(r.variantId)
      ) {
        continue;
      }
      byId.set(r.variantId, {
        variantId: r.variantId,
        name: r.productName,
        variant: variantLabel(r.variantTitle),
        sku: r.sku,
        barcode: r.barcode ?? null,
        onHand: r.onHand,
        held: r.committed,
        notStocked: !!r.notStocked,
      });
    }
    for (const l of count.lines) {
      if (byId.has(l.productVariantId)) continue;
      byId.set(l.productVariantId, {
        variantId: l.productVariantId,
        name: l.productName ?? "Deleted product",
        variant: variantLabel(l.variantTitle),
        sku: l.sku,
        barcode: null,
        onHand: l.onHand,
        held: 0,
        notStocked: false,
      });
    }
    return [...byId.values()].sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        (a.variant ?? "").localeCompare(b.variant ?? ""),
    );
  }, [rows, count.lines]);

  const saved = useMemo(
    () => new Map(count.lines.map((l) => [l.productVariantId, l.counted])),
    [count.lines],
  );
  const valueOf = (id: string) =>
    edits[id] ?? (saved.has(id) ? String(saved.get(id)) : "");
  const countedOf = (id: string): number | null => {
    const parsed = parseCount(valueOf(id));
    return parsed === undefined ? (saved.get(id) ?? null) : parsed;
  };

  // Typed but not saved yet: valid figures that differ from what's saved.
  const pending = Object.entries(edits).filter(([id, v]) => {
    const parsed = parseCount(v);
    return parsed !== undefined && parsed !== (saved.get(id) ?? null);
  });
  const invalid = Object.values(edits).some((v) => parseCount(v) === undefined);
  const pendingKey = pending.map(([id, v]) => `${id}=${v}`).join("|");

  const save = async (lines: [string, string][]) => {
    if (!lines.length) return true;
    setSaving(true);
    try {
      await actions.save(
        count.id,
        lines.map(([productVariantId, v]) => ({
          productVariantId,
          counted: parseCount(v) ?? null,
        })),
      );
      // Only what was sent: anything typed meanwhile waits its turn.
      setEdits((prev) => {
        const next = { ...prev };
        for (const [id, v] of lines) if (next[id] === v) delete next[id];
        return next;
      });
      setSaveError(null);
      return true;
    } catch (err) {
      setSaveError((err as Error).message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Saves a moment after the last change, one save at a time.
  const saveRef = useRef(save);
  const pendingRef = useRef(pending);
  useEffect(() => {
    saveRef.current = save;
    pendingRef.current = pending;
  });
  // Not while applying or cancelling: those save (or drop) it themselves.
  useEffect(() => {
    if (!pendingKey || saving || busy) return;
    const t = setTimeout(() => {
      void saveRef.current(pendingRef.current);
    }, 1200);
    return () => clearTimeout(t);
  }, [pendingKey, saving, busy]);

  // Leaving with figures not yet saved asks first.
  const unsaved = pending.length > 0 || saving;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const counted = items.filter((i) => countedOf(i.variantId) != null);
  const off = counted.filter((i) => countedOf(i.variantId) !== i.onHand);
  const found = off.reduce(
    (s, i) => s + Math.max(0, (countedOf(i.variantId) ?? 0) - i.onHand),
    0,
  );
  const missing = off.reduce(
    (s, i) => s + Math.max(0, i.onHand - (countedOf(i.variantId) ?? 0)),
    0,
  );

  const chips: FilterChip<View>[] = [
    { value: "all", label: "All items", count: items.length },
    { value: "counted", label: "Counted", count: counted.length },
    {
      value: "not_counted",
      label: "Not counted",
      count: items.length - counted.length,
    },
    { value: "off", label: "Different", count: off.length },
  ];

  const q = search.trim().toLowerCase();
  const shown = items.filter((i) => {
    const c = countedOf(i.variantId);
    if (view === "counted" && c == null) return false;
    if (view === "not_counted" && c != null) return false;
    if (view === "off" && (c == null || c === i.onHand)) return false;
    if (!q) return true;
    return [i.name, i.variant ?? "", i.sku ?? "", i.barcode ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const apply = async () => {
    setBusy(true);
    try {
      if (!(await save(pending))) return;
      await actions.complete(count.id);
      setConfirm(null);
    } catch (err) {
      setSaveError((err as Error).message);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  const cancelCount = async () => {
    setBusy(true);
    try {
      await actions.cancel(count.id);
      setEdits({});
      setConfirm(null);
    } catch (err) {
      setSaveError((err as Error).message);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  // Enter moves to the next box, so a counter can go down the list on a
  // keyboard or a scanner that ends with Enter.
  const nextOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const boxes = [
      ...document.querySelectorAll<HTMLInputElement>("[data-count-box]"),
    ];
    boxes[boxes.indexOf(e.currentTarget) + 1]?.focus();
  };

  const status = saveError
    ? `Not saved: ${saveError}`
    : invalid
      ? "Counts are whole numbers, 0 or more."
      : unsaved
        ? "Saving…"
        : counted.length
          ? "All counts saved"
          : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={view} onChange={setView} chips={chips} />
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find by name, SKU or barcode"
            className="pl-9"
            aria-label="Find an item"
          />
        </div>
      </div>

      {isLoading ? (
        <Loading />
      ) : (
        <div className="divide-y rounded-lg border">
          <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:flex">
            <div className="flex-1">Item</div>
            <div className="w-24 text-right">System has</div>
            <div className="w-28 text-right">Counted</div>
            <div className="w-16 text-right">Difference</div>
          </div>
          {shown.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              {q ? "No items match your search." : "Nothing here."}
            </p>
          )}
          {shown.map((i) => {
            const c = countedOf(i.variantId);
            const diff = c == null ? null : c - i.onHand;
            const bad = parseCount(valueOf(i.variantId)) === undefined;
            return (
              <div
                key={i.variantId}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium wrap-break-word">
                    {i.name}
                    {i.variant ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · {i.variant}
                      </span>
                    ) : null}
                  </div>
                  {(i.sku || i.held > 0) && (
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {[
                        i.sku,
                        // Held for orders is still on the shelf: count it.
                        i.held > 0 ? `${i.held} held for orders` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-24 text-sm tabular-nums sm:text-right">
                    <span className="text-xs text-muted-foreground sm:hidden">
                      System has{" "}
                    </span>
                    {i.notStocked ? (
                      <span className="text-muted-foreground">Not stocked</span>
                    ) : (
                      i.onHand
                    )}
                  </div>
                  <Input
                    data-count-box
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={valueOf(i.variantId)}
                    onChange={(e) =>
                      setEdits((prev) => ({
                        ...prev,
                        [i.variantId]: e.target.value,
                      }))
                    }
                    onKeyDown={nextOnEnter}
                    placeholder="—"
                    aria-label={`Counted: ${i.name}${i.variant ? ` ${i.variant}` : ""}`}
                    aria-invalid={bad || undefined}
                    className="w-28 text-right tabular-nums"
                    disabled={busy}
                  />
                  <div className="w-16 text-right text-sm tabular-nums text-muted-foreground">
                    {diff == null ? "" : signed(diff)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FormActionBar>
        <Button
          onClick={() => setConfirm("apply")}
          disabled={busy || counted.length === 0 || invalid}
        >
          Apply count
        </Button>
        <Button
          variant="outline"
          onClick={() => setConfirm("cancel")}
          disabled={busy}
        >
          Cancel count
        </Button>
        {status && (
          <span
            className={`ml-auto truncate text-xs ${saveError || invalid ? "text-destructive" : "text-muted-foreground"}`}
          >
            {status}
          </span>
        )}
      </FormActionBar>

      <AlertDialog
        open={confirm === "apply"}
        onOpenChange={(o) => !o && !busy && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Apply {count.reference} at {count.locationName ?? "this location"}?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  {counted.length} item{counted.length === 1 ? "" : "s"}{" "}
                  counted.{" "}
                  {off.length === 0
                    ? "Every one matches the system."
                    : `${off.length} differ${off.length === 1 ? "s" : ""}: ${found} unit${found === 1 ? "" : "s"} found, ${missing} missing.`}
                </p>
                <p>
                  Each counted item&apos;s stock becomes your count, and every
                  difference is recorded. Items you didn&apos;t count stay as
                  they are.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep counting</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void apply();
              }}
              disabled={busy}
            >
              {busy ? "Applying…" : "Apply count"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirm === "cancel"}
        onOpenChange={(o) => !o && !busy && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel {count.reference}?</AlertDialogTitle>
            <AlertDialogDescription>
              Stock isn&apos;t changed, and the count can&apos;t be picked up
              again. Start a new count to count this location later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep counting</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void cancelCount();
              }}
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {busy ? "Cancelling…" : "Cancel count"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
