"use client";

import { useCallback, useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import type { PaginationState } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table"; // adjust path if needed
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { auditColumns } from "./audit-columns";
import { AuditLogDetailsSheet } from "./audit-details-sheet";
import { AuditMobileRow } from "./audit-mobile-row";
import { useAuditLogs } from "../api/use-audit-logs";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { AuditLog } from "../types/audit.type";

/**
 * Every page size the backend returns in full (it caps a page at 1000).
 * No custom size: one larger than the cap would come back short, and the
 * page after it would skip the entries in between.
 */
const PAGE_SIZES = [50, 100, 250, 500, 1000];

const header = <PageHeader title="Audit logs" />;

/**
 * With `data` (the security history tab) it shows those rows as given,
 * even when there are none. Without, it pages, searches and counts on the
 * server, so the whole log is reachable rather than only its newest
 * entries. Decided by whether `data` was passed, not by whether it has
 * rows: an empty security history used to fall through to the full log.
 */
export function AuditTable({ data }: { data?: AuditLog[] }) {
  const serverMode = data === undefined;
  // Kept while the panel slides shut, so it doesn't empty on the way.
  const [viewing, setViewing] = useState<AuditLog | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const view = useCallback((log: AuditLog) => {
    setViewing(log);
    setDetailsOpen(true);
  }, []);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZES[0],
  });
  const debouncedSearch = useDebounceValue(search, 400);
  const columns = useMemo(() => auditColumns(view), [view]);

  const { logs, total, isLoading, status } = useAuditLogs({
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
    search: debouncedSearch,
    enabled: serverMode,
  });

  if (serverMode && (status === "loading" || isLoading)) return <Loading />;

  // The empty state is for a log with nothing in it yet; a search that
  // matches nothing keeps the table, and its own empty message, on screen.
  if (serverMode && total === 0 && !debouncedSearch.trim() && !search) {
    return (
      <section>
        {header}
        <EmptyState
          icon={<ScrollText />}
          title="No activity recorded yet"
          description="Who did what and when shows here as your team works."
        />
      </section>
    );
  }

  return (
    <section>
      {serverMode && header}
      <DataTable
        columns={columns}
        mobileRow={AuditMobileRow}
        onRowClick={view}
        data={serverMode ? logs : (data ?? [])}
        filterKey="action"
        filterPlaceholder="Search by action..."
        pageSizeOptions={serverMode ? PAGE_SIZES : undefined}
        allowCustomPageSize={!serverMode}
        serverPagination={
          serverMode
            ? {
                rowCount: total,
                pagination,
                onPaginationChange: setPagination,
              }
            : undefined
        }
        serverSearch={
          serverMode
            ? {
                value: search,
                onChange: (value) => {
                  setPagination((p) =>
                    p.pageIndex === 0 ? p : { ...p, pageIndex: 0 },
                  );
                  setSearch(value);
                },
                placeholder: "Search by user, action or details...",
              }
            : undefined
        }
        emptyState={
          serverMode
            ? {
                title: "No matching activity",
                description: "Try a different search term.",
              }
            : {
                title: "No activity recorded yet",
                description:
                  "Sign-ins and other security events will appear here.",
              }
        }
      />
      <AuditLogDetailsSheet
        log={viewing}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </section>
  );
}
