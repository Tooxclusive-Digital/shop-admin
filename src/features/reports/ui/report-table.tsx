"use client";

import { ROW_LINK } from "@/shared/config/link-styles";
import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { withBackTarget } from "@/shared/lib/back-target";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { ReportData, ReportRow } from "../types/report-data.type";

/** Shared so the footer knows whether the table is actually paging. */
const PAGE_SIZE = 25;

/**
 * Renders any report's rows, driven entirely by the columns the backend
 * sends. Nothing here knows which report it is showing.
 *
 * Built on the shared DataTable so reports get the same sorting, paging
 * and empty states as every other table in the admin — a report is not a
 * special kind of table, and having its own would drift from the rest.
 *
 * A report is meant to be read on screen; the file is a copy of it, not
 * the point of it. That is the difference between a report and an export.
 */
export function ReportTable({
  data,
  isLoading,
  backTo,
}: {
  data?: ReportData;
  isLoading?: boolean;
  /**
   * Where a linked record should send the reader back to. Passed down so
   * following a customer link and pressing back returns to this report
   * rather than the customer list.
   */
  backTo?: { href: string; label: string };
}) {
  const { money } = useFormatMoney();

  // A statement (Profit & Loss) is an ordered argument, not a data set:
  // rows marked with `emphasis` are its subtotals and only make sense in
  // the order the backend built them.
  const isStatement = useMemo(
    () => (data?.rows ?? []).some((r) => r.emphasis != null),
    [data],
  );

  const columns = useMemo<ColumnDef<ReportRow>[]>(() => {
    if (!data) return [];

    return data.columns.map((c) => ({
      accessorKey: c.field,
      // Every column sorts. A report is read by scanning for the largest
      // balance or the oldest date, so sorting is the primary way it gets
      // interrogated once it is on screen.
      header: ({ column }) => (
        // The button is inline-flex, so the wrapper's text-align does
        // not move it — right-aligned columns need the flex row pushed
        // to the end instead, so the header sits over its own figures.
        <div
          className={`flex ${c.align === "right" ? "justify-end" : "justify-start"}`}
        >
          {isStatement ? (
            <span className="font-medium">{c.title}</span>
          ) : (
            <SortableHeader column={column} title={c.title} />
          )}
        </div>
      ),
      // A statement reads top to bottom — its subtotals only mean anything
      // in place, so sorting one would turn it into a list of unrelated
      // numbers.
      enableSorting: !isStatement,
      cell: ({ row }) => {
        const value = row.original[c.field];

        // Statement-style reports (Profit & Loss) mark subtotal lines with
        // an `emphasis` field, use blank rows as section breaks, and give
        // section headers a label with no figure. In a statement an empty
        // cell is deliberate — a section heading has no amount of its own,
        // and the em dash used elsewhere for missing data would read as a
        // number that failed to load.
        const emphasised = row.original.emphasis != null;

        const display =
          value == null || value === ""
            ? isStatement
              ? ""
              : "—"
            : c.money
              ? money(value)
              : String(value);

        // Links to the underlying record when the row carries its id.
        // Not every row has one — an invoice whose customer was deleted
        // keeps the name from its snapshot but has nothing to link to —
        // so those stay plain text rather than becoming a dead link.
        const linkId = c.linkTo ? row.original[c.linkTo.idField] : null;
        const fullHref = c.linkTo?.hrefField
          ? row.original[c.linkTo.hrefField]
          : null;
        const href = fullHref
          ? String(fullHref)
          : c.linkTo && linkId
            ? `${c.linkTo.hrefBase}/${linkId}`
            : null;

        return (
          <div
            className={`whitespace-nowrap ${
              c.align === "right" ? "text-right tabular-nums" : "text-left"
            } ${emphasised ? "font-semibold" : ""}`}
          >
            {href ? (
              <Link
                href={
                  // A full link carries its own query (a new transfer's
                  // from and to), which the back target would clash with.
                  backTo && !fullHref
                    ? withBackTarget(href, backTo.href, backTo.label)
                    : href
                }
                className={ROW_LINK}
              >
                {display}
              </Link>
            ) : (
              display
            )}
          </div>
        );
      },
      // Numeric columns must sort numerically; the default string sort
      // would order 1,000 before 900.
      sortingFn: c.money || c.align === "right" ? "basic" : "auto",
    }));
  }, [data, money, backTo, isStatement]);

  const rows = useMemo(() => data?.rows ?? [], [data]);
  const rowCount = rows.length;

  // Keyed by column id so each total lands under its own column. Built
  // here rather than in DataTable because only this table knows which
  // columns are money and how to format them.
  const footerRow = useMemo(() => {
    if (!data?.totals) return undefined;
    const out: Record<string, ReactNode> = {};

    data.columns.forEach((c, i) => {
      const value = data.totals?.[c.field];
      if (value == null || value === "") return;

      const text = c.money ? money(value) : String(value);

      out[c.field] = (
        <div
          className={
            c.align === "right" ? "text-right tabular-nums" : "text-left"
          }
        >
          {text}
          {/* The row count rides with the label cell, but only once the
              table actually pages. A bare "Total" under 25 of 539 rows
              reads as a subtotal for that page; under a single page of 1
              it just adds noise. */}
          {i === 0 && rowCount > PAGE_SIZE ? (
            <span className="ml-1.5 font-normal text-muted-foreground">
              ({rowCount.toLocaleString()} {rowCount === 1 ? "row" : "rows"})
            </span>
          ) : null}
        </div>
      );
    });

    return out;
  }, [data, money, rowCount]);

  if (!data) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">
          Choose your filters and run the report.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        showSearch={false}
        defaultPageSize={PAGE_SIZE}
        emptyState={{
          title: "No data for this period",
          description: data.emptyMessage ?? "Try a wider date range.",
        }}
        footerRow={footerRow}
      />
    </div>
  );
}
