"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ConfirmDelete } from "@/shared/ui/confirm-delete";
import { useDelete, type RefetchKey } from "../hooks/use-delete-mutation";
import { leavingRow } from "../lib/row-leaves";

type RowActionsProps<T> = {
  editHref?: string;
  row: T;
  onEdit?: (row: T) => void;

  deleteEndpoint: string;
  refetchKey: RefetchKey;

  editLabel?: string;
  deleteLabel?: string;
  className?: string;

  /** Dialog copy — worth overriding wherever "item" is vaguer than it
   *  needs to be ("Delete this discount?"). */
  deleteTitle?: string;
  deleteDescription?: string;
  /** The box's button, where "Delete" is the wrong word for it. */
  deleteWords?: { label: string; busyLabel: string; doneLabel: string };

  /** Defaults to true so existing callers are unaffected. */
  canEdit?: boolean;
  canDelete?: boolean;
};

export function RowActions<T>({
  row,
  onEdit,
  deleteEndpoint,
  refetchKey,
  editLabel = "Edit",
  deleteLabel = "Delete",
  className,
  editHref,
  deleteTitle = "Are you sure?",
  deleteDescription = "This action cannot be undone.",
  deleteWords,
  canEdit = true,
  canDelete = true,
}: RowActionsProps<T>) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const { remove, refresh } = useDelete(deleteEndpoint, refetchKey);

  if (!canEdit && !canDelete) return null;

  return (
    <div
      {...leavingRow(deleteEndpoint)}
      className={`flex items-center justify-end pr-4 ${className ?? ""}`}
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Row actions"
            className="size-8 text-muted-foreground hover:text-foreground"
            // Many tables make the row itself clickable; a click on the
            // menu must not also trigger that.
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
          {canEdit && (editHref || onEdit) ? (
            // onSelect + router.push rather than a nested <Link> or
            // <Button>: an interactive element inside a menu item leaves
            // the item's own hit area dead, so only the text responded.
            <DropdownMenuItem
              onSelect={() => {
                if (editHref) router.push(editHref);
                else onEdit?.(row);
              }}
            >
              <Pencil className="size-4" />
              {editLabel}
            </DropdownMenuItem>
          ) : null}

          {canEdit && (editHref || onEdit) && canDelete ? (
            <DropdownMenuSeparator />
          ) : null}

          {canDelete && (
            // The dialog lives outside the menu — opening it from inside
            // races the menu's own unmount, which is what the old
            // preventDefault() was working around.
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setConfirmDelete(true)}
            >
              <Trash2 className="size-4" />
              {deleteLabel}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDelete
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={deleteTitle}
        description={deleteDescription}
        {...deleteWords}
        onConfirm={remove}
        onDeleted={refresh}
        rowKey={deleteEndpoint}
      />
    </div>
  );
}
