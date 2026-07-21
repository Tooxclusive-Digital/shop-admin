// features/api-keys/ui/api-keys-columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { ApiKeyRow } from "../types/api-keys.type";
import { getApiKeyStatusVariant } from "@/shared/lib/status-variants";

export const apiKeysColumns = (): ColumnDef<ApiKeyRow>[] => [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
  },
  {
    accessorKey: "prefix",
    header: "Prefix",
    cell: ({ row }) => (
      <span className="font-mono text-xs">{row.original.prefix}</span>
    ),
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={getApiKeyStatusVariant(row.original.isActive)}>
        {row.original.isActive ? "Active" : "Revoked"}
      </Badge>
    ),
  },
  {
    accessorKey: "allowedOrigins",
    header: "Allowed origins",
    cell: ({ row }) => {
      const origins = row.original.allowedOrigins ?? [];
      return origins.length ? (
        <span className="text-xs">{origins.join(", ")}</span>
      ) : (
        <span className="text-xs text-muted-foreground">Any</span>
      );
    },
  },
];
