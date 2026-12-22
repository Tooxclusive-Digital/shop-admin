"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/shared/ui/button";
import { auditDate } from "./audit-details-sheet";
import { AuditLog } from "../types/audit.type";
import { ActionBadge } from "@/shared/ui/action-badge";
import { roleLabel } from "@/features/settings/team-security/ui/users-columns";
import { SortableHeader } from "@/shared/ui/sortable-header";

const ADMIN_ROLES: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
};

export const roleName = (role?: string | null) =>
  role ? (ADMIN_ROLES[role] ?? roleLabel(role)) : null;

export const auditColumns = (
  onView: (log: AuditLog) => void,
): ColumnDef<AuditLog>[] => [
  {
    accessorKey: "name",
    header: ({ column }) => <SortableHeader column={column} title="User" />,
    cell: ({ row }) => {
      const changedBy = row.getValue<string>("name");
      return (
        <div>
          <div className="font-medium capitalize">
            {changedBy ?? "Super Admin"}
          </div>
          <div className="text-xs text-muted-foreground">
            {roleName(row.original.role)}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "timestamp",
    header: ({ column }) => <SortableHeader column={column} title="Date" />,
    cell: ({ row }) => auditDate(row.original.timestamp),
  },
  {
    accessorKey: "action",
    header: ({ column }) => <SortableHeader column={column} title="Action" />,
    cell: ({ row }) => {
      const action = row.getValue<string>("action");
      return <ActionBadge action={action} />;
    },
  },
  {
    accessorKey: "entity",
    header: ({ column }) => <SortableHeader column={column} title="Area" />,
    cell: ({ row }) => (
      <div className="capitalize">{row.getValue("entity")}</div>
    ),
  },
  {
    accessorKey: "details",
    header: "",
    cell: ({ row }) => (
      <Button variant="outline" onClick={() => onView(row.original)}>
        View
      </Button>
    ),
  },
];
