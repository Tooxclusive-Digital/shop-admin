"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useGetInventoryOverview } from "@/features/inventory/core/hooks/use-inventory";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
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
import {
  CountSheetContext,
  CountSheetMobileRow,
  countSheetColumns,
  type CountSheetState,
  type SheetItem,
} from "./count-sheet-columns";

type View = "all" | "counted" | "not_counted" | "off";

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

function searchText(...parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" ").toLowerCase();
}

/**
 * An open count: every item at the location with what the system has, and
 * a box for what's on the shelf, one thin row each. Figures save a moment
 * after they're typed, so a count can be taken over hours, or by several
 * people, and picked up again. Apply sets each counted item's stock to its
 * count; items left blank aren't touched.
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
  const [view, setView] = useState<View>("all");
  // A view's rows are fixed when it's chosen, so an item doesn't vanish
  // from "Not counted" while its figure is being typed.
  const [viewIds, setViewIds] = useState<Set<string> | null>(null);
  const [confirm, setConfirm] = useState<"apply" | "cancel" | null>(null);
  const [busy, setBusy] = useState(false);

  // Counted items the list doesn't have (archived since, say).
  // Keyed by id so saving a figure doesn't rebuild the table's rows, which
  // would send it back to its first page.
  // Archived with nothing here: nothing to count, unless it was counted.
  const kept = useMemo(
    () =>
      rows.filter((r) => !(r.productStatus === "archived" && r.onHand === 0)),
    [rows],
  );
  const listed = useMemo(() => new Set(kept.map((r) => r.variantId)), [kept]);
  const extras = count.lines.filter((l) => !listed.has(l.productVariantId));
  const extrasKey = extras.map((l) => l.productVariantId).join(",");
  const extrasRef = useRef(extras);
  useEffect(() => {
    extrasRef.current = extras;
  });

  const items = useMemo<SheetItem[]>(() => {
    const out: SheetItem[] = [];
    for (const r of kept) {
      const variant = variantLabel(r.variantTitle);
      out.push({
        variantId: r.variantId,
        name: r.productName,
        variant,
        sku: r.sku,
        barcode: r.barcode ?? null,
        onHand: r.onHand,
        held: r.committed,
        notStocked: !!r.notStocked,
        search: searchText(r.productName, variant, r.sku, r.barcode),
      });
    }
    for (const l of extrasKey ? extrasRef.current : []) {
      const variant = variantLabel(l.variantTitle);
      out.push({
        variantId: l.productVariantId,
        name: l.productName ?? "Deleted product",
        variant,
        sku: l.sku,
        barcode: null,
        onHand: l.onHand,
        held: 0,
        notStocked: false,
        search: searchText(l.productName, variant, l.sku),
      });
    }
    return out.sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        (a.variant ?? "").localeCompare(b.variant ?? ""),
    );
  }, [kept, extrasKey]);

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

  // Saves a moment after the last change, one save at a time; not while
  // applying or cancelling, which save (or drop) it themselves.
  const saveRef = useRef(save);
  const pendingRef = useRef(pending);
  useEffect(() => {
    saveRef.current = save;
    pendingRef.current = pending;
  });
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

  const inView = (v: View, i: SheetItem) => {
    const c = countedOf(i.variantId);
    if (v === "counted") return c != null;
    if (v === "not_counted") return c == null;
    if (v === "off") return c != null && c !== i.onHand;
    return true;
  };
  const counted = items.filter((i) => inView("counted", i));
  const off = items.filter((i) => inView("off", i));
  const found = off.reduce(
    (s, i) => s + Math.max(0, (countedOf(i.variantId) ?? 0) - i.onHand),
    0,
  );
  const missing = off.reduce(
    (s, i) => s + Math.max(0, i.onHand - (countedOf(i.variantId) ?? 0)),
    0,
  );

  const chips: FilterChip<View>[] = [
    { value: "all", label: "All", count: items.length },
    { value: "counted", label: "Counted", count: counted.length },
    {
      value: "not_counted",
      label: "Not counted",
      count: items.length - counted.length,
    },
    { value: "off", label: "Different", count: off.length },
  ];
  const chooseView = (v: View) => {
    setView(v);
    setViewIds(
      v === "all"
        ? null
        : new Set(items.filter((i) => inView(v, i)).map((i) => i.variantId)),
    );
  };
  const shown = useMemo(
    () => (viewIds ? items.filter((i) => viewIds.has(i.variantId)) : items),
    [items, viewIds],
  );

  const sheet: CountSheetState = {
    valueOf,
    setValue: (id, value) => setEdits((prev) => ({ ...prev, [id]: value })),
    countedOf,
    invalid: (id) => parseCount(valueOf(id)) === undefined,
    busy,
  };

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
    <CountSheetContext.Provider value={sheet}>
      <div className="space-y-4">
        <DataTable
          columns={countSheetColumns}
          data={shown}
          isLoading={isLoading}
          getRowId={(i) => i.variantId}
          filterKey="item"
          filterPlaceholder="Find by name, SKU or barcode..."
          mobileRow={CountSheetMobileRow}
          toolbarLeft={
            <FilterChips
              value={view}
              onChange={chooseView}
              chips={chips}
              scrollable
              compact
            />
          }
          emptyState={{
            title: view === "all" ? "Nothing at this location" : "Nothing here",
          }}
        />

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
                Apply {count.reference} at{" "}
                {count.locationName ?? "this location"}?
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
              <AlertDialogCancel disabled={busy}>
                Keep counting
              </AlertDialogCancel>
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
              <AlertDialogCancel disabled={busy}>
                Keep counting
              </AlertDialogCancel>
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
    </CountSheetContext.Provider>
  );
}
