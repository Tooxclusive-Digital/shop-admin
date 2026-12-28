"use client";

import { useState } from "react";
import { ConfirmDelete } from "@/shared/ui/confirm-delete";
import { Button } from "@/shared/ui/button";
import { useDelete, type RefetchKey } from "../hooks/use-delete-mutation";
import { FaTrash } from "react-icons/fa6";

type DeleteIconDialogProps = {
  /** DELETE endpoint */
  endpoint: string;

  /** React Query invalidation key */
  refetchKey?: RefetchKey;

  /** Dialog text overrides */
  title?: string;
  description?: string;

  /** Disable delete */
  disabled?: boolean;

  useIconButton?: boolean;
};

export function DeleteIconDialog({
  endpoint,
  refetchKey,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  disabled,
  useIconButton = false,
}: DeleteIconDialogProps) {
  const [open, setOpen] = useState(false);
  const { remove, refresh } = useDelete(endpoint, refetchKey);

  return (
    <>
      <Button
        variant="link"
        size="icon"
        className="text-destructive"
        disabled={disabled}
        aria-label="Delete item"
        onClick={() => setOpen(true)}
      >
        {useIconButton ? <FaTrash /> : <p className="text-xs">Remove</p>}
      </Button>

      <ConfirmDelete
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        onConfirm={remove}
        onDeleted={refresh}
      />
    </>
  );
}
