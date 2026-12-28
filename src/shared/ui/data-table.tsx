/* eslint-disable react-hooks/incompatible-library */
"use client";

import * as React from "react";
import {
  ColumnDef,
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  PaginationState,
  Row,
  RowSelectionState,
  OnChangeFn,
  Table as TableType,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/shared/ui/table";
import { cn } from "@/lib/utils";
import { opensRow } from "@/shared/lib/row-click";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { Search } from "lucide-react";
import { Checkbox } from "@/shared/ui/checkbox";
import { useAssistantPanel } from "@/features/assistant/panel/assistant-panel-provider";
import {
  SELECTION_MAX,
  type AssistantSelection,
} from "@/features/assistant/panel/page-context";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";

export type DataTableMobileRowProps<TData> = {
  row: Row<TData>;
  table: TableType<TData>;
  onRowClick?: (row: TData) => void;
};

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[] | undefined;

  /**
   * True only while there is no data at all to show yet (first load, no
   * cache/placeholder). Renders a skeleton instead of the empty state so a
   * background refetch or slow first load never flashes "No records found."
   * Pass React Query's `isPending` (v5) / `isLoading` (v4), not `isFetching`.
   */
  isLoading?: boolean;

  filterKey?: string;
  filterPlaceholder?: string;
  showSearch?: boolean;

  /** Opens a row's record. Links, buttons and menus in the row keep their
   * own clicks, so a cell doesn't have to stop them. */
  onRowClick?: (row: TData) => void;
  /** Rows with nothing to open, where only some have it. */
  canClickRow?: (row: TData) => boolean;

  defaultPageSize?: number;
  pageSizeOptions?: number[];
  allowCustomPageSize?: boolean;

  disableRowSelection?: boolean;
  toolbarRight?: React.ReactNode;
  toolbarLeft?: React.ReactNode;
  toolbarClassName?: string;

  /** ✅ Plug-in mobile renderer (like columns) */
  mobileRow?: React.ComponentType<DataTableMobileRowProps<TData>>;
  /** optionally hide table on mobile even without mobileRow */
  hideTableOnMobile?: boolean;

  tableMeta?: Record<string, unknown>;

  emptyState?: {
    title?: string;
    description?: string;
    action?: React.ReactNode; // a Button or Link
    /** What's missing, shown in the same outlined tile as EmptyState.
     * Opt-in: a table without one keeps its text-only empty row. */
    icon?: React.ReactNode;
  };

  /**
   * A pinned footer row, keyed by column id — for totals.
   *
   * Rendered in a <tfoot> so each value sits under its own column, which
   * a separate summary strip below the table cannot do. It is pinned
   * rather than appended as data: it stays visible while paging and never
   * gets sorted into the middle of the rows.
   *
   * Values are the already-formatted node for that column. Columns with
   * no entry render empty.
   */
  footerRow?: Record<string, React.ReactNode>;
  /** Label for the footer's first cell, e.g. "Total". */
  footerLabel?: string;

  /**
   * Server-driven pagination (opt in). When set, the table stops slicing
   * `data` client-side: `data` is exactly one page, `rowCount` is the
   * server total, and page changes call `onPaginationChange` so the
   * caller can refetch with the matching limit/offset. Client-side
   * sorting/filtering over the loaded page still works.
   */
  serverPagination?: {
    rowCount: number;
    pagination: PaginationState;
    onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
  };

  /**
   * Server-driven search: renders the exact same search box in the same
   * spot as filterKey/showSearch, but wired to external state so the
   * query hits the backend instead of filtering the loaded page.
   */
  serverSearch?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };

  /**
   * Server-driven sorting (opt in): the sort lives with the caller, which
   * refetches with it, so a sort covers every page rather than only the
   * one loaded. SortableHeader works unchanged.
   */
  serverSorting?: {
    sorting: SortingState;
    onSortingChange: OnChangeFn<SortingState>;
  };

  /**
   * Controlled row selection (opt in), for bulk actions the caller runs.
   * Keyed by `getRowId`, so a selection survives a refetch.
   */
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  getRowId?: (row: TData) => string;
  /**
   * Tick rows and ask the AI Assistant about them: adds a tick column and,
   * with rows ticked, a bar with Ask AI that opens the assistant's panel
   * with those rows attached (at most 50). Rows are keyed by `id`.
   */
  askAssistant?: {
    kind: AssistantSelection["kind"];
    id: (row: TData) => string;
    label: (row: TData) => string;
  };
}

function EmptyIconTile({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 items-center justify-center rounded-xl border bg-card text-muted-foreground shadow-xs [&_svg]:size-5",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  filterKey,
  filterPlaceholder,
  showSearch = true,
  onRowClick,
  canClickRow,

  defaultPageSize = 100,
  pageSizeOptions = [50, 100, 150],
  allowCustomPageSize = true,
  disableRowSelection = false,
  toolbarRight,
  toolbarLeft,
  toolbarClassName,

  mobileRow: MobileRow,
  hideTableOnMobile = false,
  tableMeta,
  emptyState,
  footerRow,
  footerLabel,
  serverPagination,
  serverSearch,
  serverSorting,
  rowSelection: controlledSelection,
  onRowSelectionChange,
  getRowId,
  askAssistant,
}: DataTableProps<TData, TValue>) {
  const clickFor = (row: TData) =>
    canClickRow && !canClickRow(row) ? undefined : onRowClick;

  const assistantPanel = useAssistantPanel();
  const ticking = Boolean(askAssistant && assistantPanel?.available);
  // The tick column, first, when rows can be asked about.
  const allColumns = React.useMemo<ColumnDef<TData, TValue>[]>(
    () =>
      ticking
        ? [
            {
              id: "select",
              enableSorting: false,
              enableHiding: false,
              header: ({ table }) => (
                <Checkbox
                  aria-label="Select all rows on this page"
                  checked={
                    table.getIsAllPageRowsSelected()
                      ? true
                      : table.getIsSomePageRowsSelected()
                        ? "indeterminate"
                        : false
                  }
                  onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
                />
              ),
              cell: ({ row }) => (
                <Checkbox
                  aria-label="Select row"
                  checked={row.getIsSelected()}
                  onCheckedChange={(v) => row.toggleSelected(!!v)}
                />
              ),
              size: 36,
            },
            ...columns,
          ]
        : columns,
    [ticking, columns],
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  const [localPagination, setLocalPagination] = React.useState<PaginationState>(
    {
      pageIndex: 0,
      pageSize: defaultPageSize,
    },
  );
  const pagination = serverPagination?.pagination ?? localPagination;
  const setPagination =
    serverPagination?.onPaginationChange ?? setLocalPagination;

  const [customOpen, setCustomOpen] = React.useState(false);
  const [customValue, setCustomValue] = React.useState<string>("");

  const table = useReactTable({
    data: data ?? [],
    columns: allColumns,
    meta: tableMeta,
    getRowId: getRowId ?? (askAssistant ? askAssistant.id : undefined),
    enableRowSelection: ticking || undefined,
    onSortingChange: serverSorting?.onSortingChange ?? setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: onRowSelectionChange ?? setRowSelection,
    onPaginationChange: setPagination,

    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),

    manualPagination: !!serverPagination,
    manualSorting: !!serverSorting,
    rowCount: serverPagination?.rowCount,

    state: {
      sorting: serverSorting?.sorting ?? sorting,
      columnFilters,
      columnVisibility,
      rowSelection: controlledSelection ?? rowSelection,
      pagination,
    },
  });

  const pageSize = table.getState().pagination.pageSize;

  const applyCustomPageSize = (value: string) => {
    setCustomValue(value);
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) {
      table.setPageSize(n);
    }
  };

  const rows = table.getRowModel().rows;

  return (
    <div className="w-full">
      {/* Optional filter bar */}
      {(filterKey && showSearch) ||
      serverSearch ||
      toolbarRight ||
      toolbarLeft ? (
        <div
          className={cn(
            "flex w-full flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between",
            toolbarClassName,
          )}
        >
          <div className="flex min-w-0 items-center gap-2">{toolbarLeft}</div>

          {/* A server search takes the row's spare room, from 288px up to
              320px; the filter chips beside it give way first. */}
          <div
            className={cn(
              "flex flex-wrap items-center gap-2 sm:flex-nowrap",
              serverSearch && "sm:flex-1 sm:justify-end",
            )}
          >
            {serverSearch ? (
              <div className="min-w-48 flex-1 sm:min-w-72 sm:max-w-80">
                <Input
                  placeholder={
                    serverSearch.placeholder ?? filterPlaceholder ?? "Search..."
                  }
                  value={serverSearch.value}
                  onChange={(event) =>
                    serverSearch.onChange(event.target.value)
                  }
                  // As tall as a default Button (36px), like the chips beside it.
                  className="h-9 w-full py-1.5 placeholder:text-xs md:h-9"
                  leftIcon={<Search size={15} />}
                />
              </div>
            ) : (
              filterKey &&
              showSearch && (
                <Input
                  placeholder={filterPlaceholder ?? "Filter..."}
                  value={
                    (table.getColumn(filterKey)?.getFilterValue() as string) ??
                    ""
                  }
                  onChange={(event) =>
                    table
                      .getColumn(filterKey)
                      ?.setFilterValue(event.target.value)
                  }
                  className="h-9 w-full py-1.5 placeholder:text-xs sm:w-72 md:h-9"
                  leftIcon={<Search size={15} />}
                />
              )
            )}
            {toolbarRight}
          </div>
        </div>
      ) : null}

      <div>
        {/* ✅ Mobile view */}
        {MobileRow ? (
          <div className="block sm:hidden">
            {isLoading && !rows.length ? (
              <div className="divide-y">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4">
                    <Skeleton className="h-4 w-2/3 mb-2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                ))}
              </div>
            ) : rows.length ? (
              <div className="divide-y" data-rows>
                {rows.map((row) => (
                  <MobileRow
                    key={row.id}
                    row={row}
                    table={table}
                    onRowClick={clickFor(row.original)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 p-5 text-center text-muted-foreground">
                {emptyState?.icon ? (
                  <EmptyIconTile>{emptyState.icon}</EmptyIconTile>
                ) : null}
                <p className="text-xs font-medium text-foreground">
                  {emptyState?.title ?? "No records found"}
                </p>
                {emptyState?.description && (
                  <p className="max-w-lg text-xs leading-relaxed">
                    {emptyState.description}
                  </p>
                )}
                {emptyState?.action}
              </div>
            )}
          </div>
        ) : null}

        {/* ✅ Desktop table (and optionally mobile too) */}
        <div
          className={hideTableOnMobile || MobileRow ? "hidden sm:block" : ""}
        >
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {isLoading && !rows.length ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {allColumns.map((_, colIdx) => (
                      <TableCell key={colIdx} className="py-2">
                        <Skeleton className="h-4 w-full max-w-40" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length ? (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    onClick={(e) => {
                      if (opensRow(e)) clickFor(row.original)?.(row.original);
                    }}
                    className={
                      clickFor(row.original)
                        ? "cursor-pointer hover:bg-muted/50 transition-colors"
                        : ""
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className="py-2.5 text-[14px] tabular-nums"
                      >
                        {cell.column.id === "actions" ||
                        cell.column.id === "select" ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onPointerDown={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </div>
                        ) : (
                          flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={allColumns.length}
                    // whitespace-normal: TableCell sets nowrap for data
                    // cells, which stopped this message wrapping — it ran
                    // the full width of the table, so max-w-lg never
                    // applied and centring had nothing to centre.
                    className="h-30 whitespace-normal text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground">
                      {emptyState?.icon ? (
                        <EmptyIconTile className="mt-5">
                          {emptyState.icon}
                        </EmptyIconTile>
                      ) : null}
                      {/* text-center on the block itself: items-center
                          centres the box, but a description long enough
                          to wrap was still left-aligned inside it. */}
                      <div className="mx-auto mt-5 max-w-lg space-y-1 text-center">
                        <p className="text-sm font-semibold text-foreground">
                          {emptyState?.title ?? "No records found"}
                        </p>
                        {emptyState?.description && (
                          <p className="text-xs leading-relaxed">
                            {emptyState.description}
                          </p>
                        )}
                      </div>
                      {emptyState?.action}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>

            {/* Totals stay pinned under their own columns. Rendered only
                when there are rows: a total under an empty table would
                read as a real figure of zero. */}
            {footerRow && table.getRowModel().rows?.length ? (
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  {table.getVisibleLeafColumns().map((col, i) => (
                    <TableCell
                      key={col.id}
                      className="whitespace-nowrap font-semibold"
                    >
                      {footerRow[col.id] ??
                        // The label under the first real column, not the
                        // tick column.
                        (i === (ticking ? 1 : 0)
                          ? (footerLabel ?? "Total")
                          : null)}
                    </TableCell>
                  ))}
                </TableRow>
              </TableFooter>
            ) : null}
          </Table>
        </div>
      </div>

      {/* Rows ticked: ask the AI Assistant about them. On the primary
          colour, so it stands out from the white table (Tyler,
          2026-11-21: "getting lost because its white"). */}
      {ticking &&
        askAssistant &&
        table.getSelectedRowModel().rows.length > 0 && (
          <div className="pointer-events-none sticky bottom-4 z-30 mt-3 flex justify-center">
            <div className="pointer-events-auto flex items-center gap-1 rounded-xl bg-primary py-1.5 pl-3.5 pr-1.5 text-primary-foreground shadow-[0_6px_24px_rgba(48,49,61,0.22)]">
              <span className="mr-1 text-sm font-semibold">
                {table.getSelectedRowModel().rows.length} selected
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                onClick={() => table.resetRowSelection()}
              >
                Clear
              </Button>
              <span
                aria-hidden
                className="mx-1 h-5 w-px bg-primary-foreground/30"
              />
              <Button
                variant="ghost"
                size="sm"
                className="bg-primary-foreground font-semibold text-primary hover:bg-primary-foreground/90 hover:text-primary"
                onClick={() =>
                  assistantPanel?.openPanel({
                    selection: {
                      kind: askAssistant.kind,
                      items: table
                        .getSelectedRowModel()
                        .rows.slice(0, SELECTION_MAX)
                        .map((r) => ({
                          id: askAssistant.id(r.original),
                          label: askAssistant.label(r.original),
                        })),
                    },
                  })
                }
              >
                <AssistantMark size={16} />
                Ask AI
              </Button>
            </div>
          </div>
        )}

      {/* Footer */}
      {!disableRowSelection && (
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-muted-foreground">
            {/* With server paging the loaded rows are one page; the
                server's count is the total. */}
            {serverPagination?.rowCount ??
              table.getFilteredRowModel().rows.length}{" "}
            in total
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Rows:</span>

              <select
                className="h-9 rounded-md border bg-background px-2 text-sm"
                value={customOpen ? "custom" : String(pageSize)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "custom") {
                    setCustomOpen(true);
                    setCustomValue(String(pageSize));
                  } else {
                    setCustomOpen(false);
                    setCustomValue("");
                    table.setPageSize(Number(v));
                  }
                }}
              >
                {pageSizeOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
                {allowCustomPageSize && <option value="custom">Custom…</option>}
              </select>

              {allowCustomPageSize && customOpen && (
                <Input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="e.g. 25"
                  className="w-24"
                  value={customValue}
                  onChange={(e) => applyCustomPageSize(e.target.value)}
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="clean"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </Button>
              <Button
                variant="clean"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
