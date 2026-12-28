"use client";

import { RELATED_LINK } from "@/shared/config/link-styles";
import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";
import {
  FiCopy,
  FiCheck,
  FiExternalLink,
  FiToggleLeft,
  FiToggleRight,
  FiTrash2,
  FiCreditCard,
} from "react-icons/fi";
import { Badge } from "@/shared/ui/badge";
import { leavingRow } from "@/shared/lib/row-leaves";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import type { PaymentLink } from "../hooks/use-payment-links";
import { SortableHeader } from "@/shared/ui/sortable-header";

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <button
      onClick={onCopy}
      className="inline-flex items-center gap-1 text-xs transition-colors text-muted-foreground hover:text-foreground"
      title="Copy link"
    >
      {copied ? (
        <FiCheck className="h-3.5 w-3.5 text-green-600" />
      ) : (
        <FiCopy className="h-3.5 w-3.5" />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export type PaymentLinkHandlers = {
  onToggle: (row: PaymentLink) => void;
  onDelete: (row: PaymentLink) => void;
  onViewPayments: (row: PaymentLink) => void;
};

export function PaymentLinkMenu({
  link,
  onToggle,
  onDelete,
  onViewPayments,
}: PaymentLinkHandlers & { link: PaymentLink }) {
  const isActive = link.status === "active";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          {...leavingRow(link.id)}
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 bg-card">
        <DropdownMenuItem onClick={() => onViewPayments(link)}>
          <FiCreditCard className="h-4 w-4 mr-2 text-muted-foreground" />
          View payments
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onToggle(link)}>
          {isActive ? (
            <FiToggleLeft className="h-4 w-4 mr-2 text-muted-foreground" />
          ) : (
            <FiToggleRight className="h-4 w-4 mr-2 text-green-600" />
          )}
          {isActive ? "Deactivate" : "Activate"}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onDelete(link)}
          className="text-destructive focus:text-destructive"
        >
          <FiTrash2 className="h-4 w-4 mr-2" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function paymentLinkColumns({
  onToggle,
  onDelete,
  onViewPayments,
  fromMinor,
}: PaymentLinkHandlers & {
  fromMinor: (value: unknown, currency?: string | null) => string;
}): ColumnDef<PaymentLink>[] {
  return [
    {
      accessorKey: "status",
      header: ({ column }) => <SortableHeader column={column} title="Status" />,
      cell: ({ row }) => {
        const isActive = row.original.status === "active";
        return (
          <Badge variant={getActiveInactiveVariant(isActive)}>
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Link",
      cell: ({ row }) => {
        const link = row.original;
        return (
          <div className="min-w-0 max-w-[280px]">
            <div className="font-medium truncate">{link.title}</div>
            <div className="text-xs text-muted-foreground font-mono">
              {link.reference}
            </div>
            {link.description && (
              <div className="text-xs text-muted-foreground truncate">
                {link.description}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "amountMinor",
      header: ({ column }) => <SortableHeader column={column} title="Amount" />,
      cell: ({ row }) => (
        <span className="tabular-nums font-semibold">
          {fromMinor(row.original.amountMinor, row.original.currency)}
        </span>
      ),
    },
    {
      id: "usage",
      header: "Usage",
      cell: ({ row }) => {
        const link = row.original;
        const label =
          link.maxUses != null
            ? `${link.usedCount}/${link.maxUses} uses`
            : `${link.usedCount} used`;

        if (link.usedCount === 0) {
          return <span className="text-sm text-muted-foreground">{label}</span>;
        }

        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewPayments(link);
            }}
            className={`text-sm tabular-nums ${RELATED_LINK}`}
          >
            {label}
          </button>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: "expiresAt",
      header: ({ column }) => <SortableHeader column={column} title="Expires" />,
      cell: ({ row }) => {
        const expiresAt = row.original.expiresAt;
        return (
          <span className="text-sm text-muted-foreground">
            {expiresAt ? new Date(expiresAt).toLocaleDateString() : "Never"}
          </span>
        );
      },
    },
    {
      id: "link",
      header: "Pay link",
      cell: ({ row }) => {
        const payUrl = row.original.payUrl;
        if (!payUrl) {
          return (
            <span className="text-xs text-muted-foreground">
              No domain configured
            </span>
          );
        }
        return (
          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="max-w-40 truncate text-xs text-muted-foreground">
              {payUrl}
            </span>
            <CopyLinkButton url={payUrl} />
            <a
              href={payUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs transition-colors text-muted-foreground hover:text-foreground"
              title="Preview"
            >
              <FiExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        );
      },
      enableSorting: false,
    },
    {
      id: "actions",
      header: () => <p className="text-right ml-auto pr-4">Actions</p>,
      cell: ({ row }) => {
        const link = row.original;
        return (
          <div
            className="flex items-center justify-end pr-4"
            onClick={(e) => e.stopPropagation()}
          >
            <PaymentLinkMenu
              link={link}
              onToggle={onToggle}
              onDelete={onDelete}
              onViewPayments={onViewPayments}
            />
          </div>
        );
      },
    },
  ];
}
