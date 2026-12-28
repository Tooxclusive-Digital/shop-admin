"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { ConfirmDelete } from "@/shared/ui/confirm-delete";

type Props = {
  /** Throws if it didn't work. */
  onConfirm: () => Promise<unknown>;
  /** Opens the page to go to next. */
  onDeleted: () => void;
};

export function DeleteCampaignAlert({ onConfirm, onDeleted }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
        Delete campaign
      </Button>
      <ConfirmDelete
        open={open}
        onOpenChange={setOpen}
        title="Delete this campaign?"
        description="This will permanently delete the draft campaign. This action cannot be undone."
        label="Yes, delete"
        onConfirm={onConfirm}
        onDeleted={onDeleted}
        leavesPage
      />
    </>
  );
}
