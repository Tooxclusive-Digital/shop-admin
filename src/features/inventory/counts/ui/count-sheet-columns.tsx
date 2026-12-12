"use client";

import { createContext, useContext } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Input } from "@/shared/ui/input";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { signed } from "./stock-count-columns";

/** One item on the sheet: what the system has here, and what's counted. */
export type SheetItem = {
  variantId: string;
  name: string;
  variant: string | null;
  sku: string | null;
  barcode: string | null;
  onHand: number;
  held: number;
  notStocked: boolean;
  /** Name, variant, SKU and barcode, for the table's search. */
  search: string;
};

/**
 * The figures typed on the sheet, for its cells. Through context rather
 * than the columns, so the columns never change and a box keeps its focus
 * while its figure is typed.
 */
export type CountSheetState = {
  valueOf: (variantId: string) => string;
  setValue: (variantId: string, value: string) => void;
  countedOf: (variantId: string) => number | null;
  invalid: (variantId: string) => boolean;
  busy: boolean;
};

export const CountSheetContext = createContext<CountSheetState | null>(null);

function useSheet() {
  const state = useContext(CountSheetContext);
  if (!state) throw new Error("CountSheetContext is missing");
  return state;
}

/** Enter moves to the next box: down the list on a keyboard or a scanner. */
function nextOnEnter(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const boxes = [
    ...document.querySelectorAll<HTMLInputElement>("[data-count-box]"),
  ].filter((b) => b.offsetParent !== null);
  boxes[boxes.indexOf(e.currentTarget) + 1]?.focus();
}

function CountBox({ item }: { item: SheetItem }) {
  const s = useSheet();
  return (
    <Input
      data-count-box
      type="number"
      inputMode="numeric"
      min={0}
      step={1}
      value={s.valueOf(item.variantId)}
      onChange={(e) => s.setValue(item.variantId, e.target.value)}
      onKeyDown={nextOnEnter}
      placeholder="—"
      aria-label={`Counted: ${item.name}${item.variant ? ` ${item.variant}` : ""}`}
      aria-invalid={s.invalid(item.variantId) || undefined}
      className="h-8 md:h-8 py-1 text-right text-sm sm:text-sm tabular-nums"
      disabled={s.busy}
    />
  );
}

function Difference({ item }: { item: SheetItem }) {
  const s = useSheet();
  const c = s.countedOf(item.variantId);
  if (c == null) return null;
  const diff = c - item.onHand;
  return (
    <span
      className={`tabular-nums ${diff === 0 ? "text-muted-foreground" : ""}`}
    >
      {signed(diff)}
    </span>
  );
}

function SystemHas({ item }: { item: SheetItem }) {
  if (item.notStocked) {
    return <span className="text-muted-foreground">Not stocked</span>;
  }
  return (
    <span className="tabular-nums">
      {item.onHand}
      {/* Held for orders is still on the shelf: count it. */}
      {item.held > 0 ? (
        <span className="text-xs text-muted-foreground">
          {" "}
          · {item.held} held
        </span>
      ) : null}
    </span>
  );
}

function ItemName({ item }: { item: SheetItem }) {
  return (
    <div
      // Narrower below 1280px, so Difference stays on screen.
      className="max-w-56 truncate xl:max-w-md"
      title={item.variant ? `${item.name} · ${item.variant}` : item.name}
    >
      {item.name}
      {item.variant ? (
        <span className="font-normal text-muted-foreground">
          {" "}
          · {item.variant}
        </span>
      ) : null}
    </div>
  );
}

const right = (title: string) => {
  const Header = () => <div className="text-right">{title}</div>;
  Header.displayName = `Header(${title})`;
  return Header;
};

/**
 * The count sheet's columns: one thin row per item. The item column's
 * value is the search text, so the table's search box finds an item by
 * name, SKU or barcode.
 */
export const countSheetColumns: ColumnDef<SheetItem>[] = [
  {
    id: "item",
    accessorFn: (i) => i.search,
    header: ({ column }) => <SortableHeader column={column} title="Item" />,
    cell: ({ row }) => <ItemName item={row.original} />,
  },
  {
    id: "sku",
    accessorFn: (i) => i.sku ?? "",
    header: "SKU",
    cell: ({ row }) => (
      <span className="font-normal text-muted-foreground">
        {row.original.sku ?? "—"}
      </span>
    ),
  },
  {
    id: "onHand",
    accessorFn: (i) => i.onHand,
    header: right("System has"),
    cell: ({ row }) => (
      <div className="text-right">
        <SystemHas item={row.original} />
      </div>
    ),
  },
  {
    id: "counted",
    header: right("Counted"),
    cell: ({ row }) => (
      <div className="ml-auto w-24">
        <CountBox item={row.original} />
      </div>
    ),
    enableSorting: false,
  },
  {
    id: "difference",
    header: right("Difference"),
    cell: ({ row }) => (
      <div className="text-right">
        <Difference item={row.original} />
      </div>
    ),
    enableSorting: false,
  },
];

/** An item on a phone: name and SKU, what the system has, and the box. */
export function CountSheetMobileRow({
  row,
}: DataTableMobileRowProps<SheetItem>) {
  const i = row.original;
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">
          {i.name}
          {i.variant ? (
            <span className="font-normal text-muted-foreground">
              {" "}
              · {i.variant}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-x-1.5 text-xs text-muted-foreground">
          {i.sku ? <span>{i.sku} ·</span> : null}
          {i.notStocked ? (
            <SystemHas item={i} />
          ) : (
            <span>
              Has <SystemHas item={i} />
            </span>
          )}
          <Difference item={i} />
        </div>
      </div>
      <div className="w-20 shrink-0">
        <CountBox item={i} />
      </div>
    </div>
  );
}
