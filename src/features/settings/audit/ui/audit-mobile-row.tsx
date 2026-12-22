"use client";

import { ActionBadge } from "@/shared/ui/action-badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import type { AuditLog } from "../types/audit.type";
import { roleName } from "./audit-columns";
import { AuditLogDetailsSheet, auditDate } from "./audit-details-sheet";

/** A log entry on a phone: who, where and when; what they did. */
export function AuditMobileRow({ row }: DataTableMobileRowProps<AuditLog>) {
  const log = row.original;
  return (
    <MobileListRow
      title={<span className="capitalize">{log.name ?? "Super Admin"}</span>}
      lines={[
        <span key="area" className="capitalize">
          {facts(roleName(log.role), log.entity)}
        </span>,
        auditDate(log.timestamp),
      ]}
      status={<ActionBadge action={log.action} />}
      actions={<AuditLogDetailsSheet initialData={log} />}
    />
  );
}
