"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  DataTable,
  type DataTableMobileRowProps,
} from "@/shared/ui/data-table";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { StockCountDetail } from "../types/stock-count.type";
import { signed } from "./stock-count-columns";

type ResultRow = {
  variantId: string;
  name: string;
  variant: string | null;
  sku: string | null;
  had: number;
  counted: number;
  diff: number;
  /** The difference at cost, formatted; "" when it matched or has no cost. */
  value: string;
  search: string;
};

function variantLabel(title: string | null) {
  return title && title !== "Default Title" ? title : null;
}

const right = (title: string) => {
  const Header = () => <div className="text-right">{title}</div>;
  Header.displayName = `Header(${title})`;
  return Header;
};

/** Applied: what the system had then, and the difference at cost. Open or
 *  cancelled: what the system has now. */
function resultColumns(applied: boolean): ColumnDef<ResultRow>[] {
  return [
    {
      id: "item",
      accessorFn: (r) => r.search,
      header: ({ column }) => <SortableHeader column={column} title="Item" />,
      cell: ({ row }) => {
        const r = row.original;
        return (
          <div
            // Narrower below 1280px, so the last columns stay on screen.
            className="max-w-56 truncate xl:max-w-md"
            title={r.variant ? `${r.name} · ${r.variant}` : r.name}
          >
            {r.name}
            {r.variant ? (
              <span className="font-normal text-muted-foreground">
                {" "}
                · {r.variant}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "sku",
      accessorFn: (r) => r.sku ?? "",
      header: "SKU",
      cell: ({ row }) => (
        <span className="font-normal text-muted-foreground">
          {row.original.sku ?? "—"}
        </span>
      ),
    },
    {
      id: "had",
      accessorFn: (r) => r.had,
      header: right(applied ? "System had" : "System has"),
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{row.original.had}</div>
      ),
    },
    {
      id: "counted",
      accessorFn: (r) => r.counted,
      header: right("Counted"),
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{row.original.counted}</div>
      ),
    },
    {
      id: "diff",
      accessorFn: (r) => r.diff,
      header: right("Difference"),
      cell: ({ row }) => (
        <div
          className={`text-right tabular-nums ${row.original.diff === 0 ? "text-muted-foreground" : ""}`}
        >
          {signed(row.original.diff)}
        </div>
      ),
    },
    ...(applied
      ? [
          {
            id: "value",
            header: right("At cost"),
            cell: ({ row }) => (
              <div className="text-right tabular-nums text-muted-foreground">
                {row.original.value}
              </div>
            ),
          } satisfies ColumnDef<ResultRow>,
        ]
      : []),
  ];
}

const APPLIED_COLUMNS = resultColumns(true);
const OPEN_COLUMNS = resultColumns(false);

function ResultMobileRow({ row }: DataTableMobileRowProps<ResultRow>) {
  const r = row.original;
  return (
    <div className="px-3 py-2">
      <div className="truncate text-sm font-medium">
        {r.name}
        {r.variant ? (
          <span className="font-normal text-muted-foreground">
            {" "}
            · {r.variant}
          </span>
        ) : null}
      </div>
      <div className="text-xs text-muted-foreground tabular-nums">
        {[
          r.sku,
          `Had ${r.had}`,
          `Counted ${r.counted}`,
          signed(r.diff),
          // A missing cost's dash only makes sense in its column.
          r.value && r.value !== "—" ? r.value : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </div>
    </div>
  );
}

/**
 * A count that's been applied or cancelled, or an open one for someone
 * who can only look: each counted item against what the system had (or
 * has now, while open). Differences first, biggest first.
 */
export function CountResult({ count }: { count: StockCountDetail }) {
  const { money } = useFormatMoney();
  const applied = count.status === "completed";

  const rows: ResultRow[] = count.lines
    .map((l) => {
      const had = applied ? (l.expected ?? l.counted) : l.onHand;
      const diff = l.counted - had;
      const variant = variantLabel(l.variantTitle);
      return {
        variantId: l.productVariantId,
        name: l.productName ?? "Deleted product",
        variant,
        sku: l.sku,
        had,
        counted: l.counted,
        diff,
        // No cost price on the item: a dash, not a blank.
        value:
          !applied || diff === 0
            ? ""
            : l.unitCost != null
              ? money(diff * l.unitCost)
              : "—",
        search: [l.productName, variant, l.sku]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      };
    })
    .sort(
      (a, b) =>
        Math.abs(b.diff) - Math.abs(a.diff) || a.name.localeCompare(b.name),
    );

  const off = rows.filter((r) => r.diff !== 0);
  const net = off.reduce((s, r) => s + r.diff, 0);
  const costed = count.lines.filter(
    (l) =>
      applied &&
      l.unitCost != null &&
      l.expected != null &&
      l.counted !== l.expected,
  );
  const value = costed.reduce(
    (s, l) => s + (l.counted - (l.expected ?? 0)) * (l.unitCost ?? 0),
    0,
  );

  // The summary shares the search box's row, as chips do on other lists.
  const summary =
    rows.length > 0 ? (
      <p className="text-sm text-muted-foreground tabular-nums">
        {rows.length} item{rows.length === 1 ? "" : "s"} counted
        {" · "}
        {off.length === 0
          ? applied
            ? "all matched"
            : "all match so far"
          : `${off.length} different, ${signed(net)} unit${Math.abs(net) === 1 ? "" : "s"} overall`}
        {costed.length > 0 ? ` · ${money(value)} at cost` : ""}
        {count.status === "cancelled" ? " · stock wasn't changed" : ""}
      </p>
    ) : null;

  return (
    <DataTable
      columns={applied ? APPLIED_COLUMNS : OPEN_COLUMNS}
      data={rows}
      getRowId={(r) => r.variantId}
      filterKey="item"
      filterPlaceholder="Find by name or SKU..."
      toolbarLeft={summary}
      mobileRow={ResultMobileRow}
      emptyState={{ title: "Nothing was counted" }}
    />
  );
}
