"use client";

import { DataTable } from "@/shared/ui/data-table"; // adjust path if needed
import { auditColumns } from "./audit-columns";
import { useAuditLogs } from "../api/use-audit-logs";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { AuditLog } from "../types/audit.type";

export function AuditTable({ data = [] }: { data?: AuditLog[] }) {
  const { logs, isLoading, status } = useAuditLogs();
  if (status === "loading" || isLoading) return <Loading />;

  const rows = data.length ? data : logs;

  if (rows.length === 0) {
    return (
      <section>
        <PageHeader
          title="Audit Logs"
          description="View and search through audit logs of system activities."
          tooltip="Audit logs provide a detailed record of system activities for security and compliance purposes."
        />
        <EmptyState
          illustration={{ src: "/illustrations/meditating.svg", alt: "" }}
          title="No activity recorded yet"
          description="As your team creates, updates, and deletes things across the admin, a record of who did what and when will build up here."
        />
      </section>
    );
  }

  return (
    <section>
      {!data.length && (
        <PageHeader
          title="Audit Logs"
          description="View and search through audit logs of system activities."
          tooltip="Audit logs provide a detailed record of system activities for security and compliance purposes."
        />
      )}
      <DataTable
        columns={auditColumns}
        data={rows}
        filterKey="action" // or "name" if you prefer
        filterPlaceholder="Search by action..."
      />
    </section>
  );
}
