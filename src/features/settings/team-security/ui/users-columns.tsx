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
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            {u.avatar ? (
              <Image
                alt={`${u.first_name} ${u.last_name} avatar`}
                src={u.avatar}
                className="rounded-full object-cover"
                width={40}
                height={40}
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
    cell: ({ row }) => {
      const roleLabels: Record<string, string> = {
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

      const label = roleLabels[row.original.role] ?? "Unknown";

      return <Badge variant="outline">{label}</Badge>;
    },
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
      <SortableHeader column={column} title="Last Login" />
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
    header: "Action",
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
