// features/team-security/ui/users-table.tsx
"use client";

import { DataTable } from "@/shared/ui/data-table";
import type { User } from "../types/user.type";
import { usersColumns } from "./users-columns";
import { UsersMobileRow } from "./users-mobile-row";

export function UsersTable({
  data,
  onEdit,
  onRemove,
  onRestore,
  currentUserId,
}: {
  data: User[];
  onEdit: (user: User) => void;
  onRemove: (user: User) => void;
  onRestore: (user: User) => void;
  currentUserId?: string;
}) {
  return (
    <DataTable
      columns={usersColumns({ onEdit, onRemove, onRestore, currentUserId })}
      data={data}
      filterKey="user"
      filterPlaceholder="Search users..."
      mobileRow={UsersMobileRow}
      onRowClick={onEdit}
      emptyState={{
        title: "No users match your search",
      }}
      // ✅ so the mobile row can call onEdit without coupling to column defs
      tableMeta={{ onEdit, onRemove, onRestore, currentUserId }}
    />
  );
}
