"use client";

import {
  MoreVertical,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from "lucide-react";
import { leavingRow } from "@/shared/lib/row-leaves";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { ShippingOption } from "../hooks/use-shipping-options";

/**
 * The row menu for one shipping option, shared by the table and the
 * mobile row. Delete only asks: the confirm dialog lives with the page,
 * since opening one from inside the menu races the menu's own unmount.
 */
export function ShippingOptionActions({
  opt,
  onEdit,
  onToggle,
  onDelete,
  canUpdate = true,
  canDelete = true,
}: {
  opt: ShippingOption;
  onEdit?: (row: ShippingOption) => void;
  onToggle?: (row: ShippingOption) => void;
  onDelete?: (row: ShippingOption) => void;
  canUpdate?: boolean;
  canDelete?: boolean;
}) {
  if (!canUpdate && !canDelete) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          {...leavingRow(opt.id)}
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${opt.name}`}
          className="size-8 text-muted-foreground hover:text-foreground"
          // The row opens the editor on click; the menu must not as well.
          onClick={(e) => e.stopPropagation()}
        >
          <MoreVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-44"
        onClick={(e) => e.stopPropagation()}
      >
        {canUpdate ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit?.(opt)}>
              <Pencil className="size-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onToggle?.(opt)}>
              {opt.isActive ? (
                <ToggleLeft className="size-4" />
              ) : (
                <ToggleRight className="size-4" />
              )}
              {opt.isActive ? "Deactivate" : "Activate"}
            </DropdownMenuItem>
          </>
        ) : null}

        {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}

        {canDelete ? (
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => onDelete?.(opt)}
          >
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
