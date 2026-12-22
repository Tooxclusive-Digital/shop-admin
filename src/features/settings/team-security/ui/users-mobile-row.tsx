/* eslint-disable @typescript-eslint/no-explicit-any */
// features/team-security/ui/users-mobile-row.tsx
"use client";

import Image from "next/image";
import { formatDistanceToNow } from "date-fns";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { Button } from "@/shared/ui/button";
import { UserIcon } from "lucide-react";
import type { User } from "../types/user.type";
import { roleLabel } from "./users-columns";
import {
  getUserStatusLabel,
  getUserStatusVariant,
} from "@/shared/lib/status-variants";

function StatusBadge({ isActive }: { isActive?: boolean }) {
  const s = isActive === false ? "inactive" : "active";
  return (
    <Badge variant={getUserStatusVariant(s)}>{getUserStatusLabel(s)}</Badge>
  );
}

export function UsersMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<User>) {
  const u = row.original;

  // pull actions from table meta (no need to change your columns)
  const meta = (table.options.meta ?? {}) as {
    onEdit?: (user: User) => void;
    onRemove?: (user: User) => void;
    onRestore?: (user: User) => void;
    currentUserId?: string;
  };

  const isSelf = meta.currentUserId != null && u.id === meta.currentUserId;
  const isInactive = u.isActive === false;

  const lastLogin = u.lastLogin
    ? formatDistanceToNow(new Date(u.lastLogin), { addSuffix: true })
    : null;

  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(u))}
      media={
        <div className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-muted">
          {u.avatar ? (
            <Image
              alt={`${u.first_name} ${u.last_name} avatar`}
              src={u.avatar}
              className="size-10 object-cover"
              width={40}
              height={40}
            />
          ) : (
            <UserIcon className="size-5 text-muted-foreground" />
          )}
        </div>
      }
      title={name || u.email}
      lines={[
        name && u.email,
        facts(
          roleLabel(u.role as any),
          lastLogin ? `Signed in ${lastLogin}` : "Never signed in",
        ),
      ]}
      status={<StatusBadge isActive={u.isActive} />}
      footer={
        <div className="flex gap-2 pl-[52px]">
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            onClick={() => meta.onEdit?.(u)}
          >
            {u.role === "owner" ? "View" : "Edit"}
          </Button>
          {isInactive ? (
            <Button
              size="sm"
              variant="outline"
              className="h-8"
              onClick={() => meta.onRestore?.(u)}
            >
              Restore
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-destructive hover:text-destructive"
              onClick={() => meta.onRemove?.(u)}
              disabled={u.role === "owner" || isSelf}
            >
              Remove
            </Button>
          )}
        </div>
      }
    />
  );
}
