"use client";

import { ColumnDef } from "@tanstack/react-table";
import Image from "next/image";
import { formatDistanceToNow } from "date-fns";

import { SortableHeader } from "@/shared/ui/sortable-header";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

import type { User } from "../types/user.type";
import { UserIcon } from "lucide-react";
import {
  getUserStatusLabel,
  getUserStatusVariant,
} from "@/shared/lib/status-variants";

type UsersColumnsOptions = {
  onEdit: (user: User) => void;
  onRemove: (user: User) => void;
  onRestore: (user: User) => void;
  currentUserId?: string;
};

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  manager: "Manager",
  staff: "Staff",
  support: "Support",
  inventory_manager: "Inventory Manager",
  warehouse_staff: "Warehouse Staff",
  logistics_officer: "Logistics Officer",
  sales: "Sales",
  sales_lead: "Sales Lead",
  marketing: "Marketing",
  accountant: "Accountant",
};

/** A role's name; one the business made itself shows as it was named. */
export const roleLabel = (role?: string | null) =>
  role ? (ROLE_LABELS[role] ?? role.replace(/_/g, " ")) : "No role";

export const usersColumns = ({
  onEdit,
  onRemove,
  onRestore,
  currentUserId,
}: UsersColumnsOptions): ColumnDef<User>[] => [
  {
    id: "user",
    accessorFn: (row) => `${row.first_name} ${row.last_name}`.trim(),
    header: ({ column }) => <SortableHeader column={column} title="User" />,
    cell: ({ row }) => {
      const u = row.original;
      return (
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
            {u.avatar ? (
              <Image
                alt={`${u.first_name} ${u.last_name} avatar`}
                src={u.avatar}
                className="rounded-full object-cover"
                width={36}
                height={36}
              />
            ) : (
              <UserIcon className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-medium truncate">
              {u.first_name} {u.last_name}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {u.email}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    id: "role",
    accessorKey: "role",
    header: ({ column }) => <SortableHeader column={column} title="Role" />,
    cell: ({ row }) => roleLabel(row.original.role),
  },
  {
    id: "status",
    accessorFn: (row) => (row.isActive === false ? "inactive" : "active"),
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => {
      const status = row.original.isActive === false ? "inactive" : "active";
      return (
        <Badge variant={getUserStatusVariant(status)}>
          {getUserStatusLabel(status)}
        </Badge>
      );
    },
  },
  {
    id: "lastLogin",
    accessorFn: (row) => row.lastLogin ?? "",
    header: ({ column }) => (
      <SortableHeader column={column} title="Last sign in" />
    ),
    cell: ({ row }) => {
      const lastLogin = row.original.lastLogin;
      return lastLogin ? (
        <span className="text-sm">
          {formatDistanceToNow(new Date(lastLogin), { addSuffix: true })}
        </span>
      ) : (
        <span className="text-sm text-muted-foreground">Never</span>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const u = row.original;
      const isSelf = currentUserId != null && u.id === currentUserId;
      const isInactive = u.isActive === false;

      return (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => onEdit(u)}>
            {/* The owner can't be edited, but their stores and locations
                can still be seen. */}
            {u.role === "owner" ? "View" : "Edit"}
          </Button>
          {isInactive ? (
            <Button size="sm" variant="outline" onClick={() => onRestore(u)}>
              Restore
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onRemove(u)}
              disabled={u.role === "owner" || isSelf}
            >
              Remove
            </Button>
          )}
        </div>
      );
    },
  },
];
