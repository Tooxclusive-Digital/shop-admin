"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { ColourPickerField, Swatch } from "./colour-picker-field";
import { useCreateColor, useUpdateColor } from "../hooks/use-colors";
import type { ProductColorWithUsage } from "../types/color.type";

const HEX = /^#[0-9a-fA-F]{6}$/;

export function ColourFormDialog({
  open,
  onOpenChange,
  editing,
  onCreated,
}: ColourFormDialogProps) {
  // Remounted per colour (see the key below), so the fields can simply
  // initialise from props — no effect syncing state that a re-open
  // would otherwise leave stale.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ColourFormBody
        key={editing?.id ?? "new"}
        onOpenChange={onOpenChange}
        editing={editing}
        onCreated={onCreated}
      />
    </Dialog>
  );
}

type ColourFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Absent when adding. */
  editing?: ProductColorWithUsage | null;
  /** Fired with the new colour's id, so a caller can select it. */
  onCreated?: (colorId: string) => void;
};

function ColourFormBody({
  onOpenChange,
  editing,
  onCreated,
}: Omit<ColourFormDialogProps, "open">) {
  const [name, setName] = useState(editing?.name ?? "");
  const [hex, setHex] = useState(editing?.hex ?? "#000000");

  const create = useCreateColor();
  const update = useUpdateColor();
  const isEdit = !!editing;
  const busy = create.isPending || update.isPending;

  const nameValid = name.trim().length > 0;
  const hexValid = HEX.test(hex);
  const canSubmit = nameValid && hexValid && !busy;

  const saved = useDone();
  const submit = async () => {
    if (!canSubmit) return;

    if (isEdit && editing) {
      await update.mutateAsync({
        colorId: editing.id,
        payload: { name: name.trim(), hex },
      });
    } else {
      const result = await create.mutateAsync({ name: name.trim(), hex });
      onCreated?.(result.color.id);
      // It was already there: a toast says so, so not "Added".
      if (!result.created) return onOpenChange(false);
    }

    saved.show(() => onOpenChange(false));
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit colour" : "Add colour"}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? "Changes apply everywhere this colour is used."
            : "Name it the way your customers will see it — the name appears in the cart and on invoices."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-2">
        <div className="space-y-2">
          <Label htmlFor="colour-name">Name</Label>
          <Input
            id="colour-name"
            value={name}
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
            placeholder="Bordeaux"
            autoFocus
          />
        </div>

        <ColourPickerField
          id="colour-hex"
          value={hex}
          onChange={setHex}
          disabled={busy}
        />

        {/* Shown at the size it will actually appear on the storefront,
              so a merchant can see a pale colour disappearing before
              they save it rather than after. */}
        <div className="flex items-center gap-3 rounded-md border border-border bg-muted/40 px-3 py-2">
          <Swatch hex={hexValid ? hex : "#FFFFFF"} />
          <span className="text-sm text-muted-foreground">
            {name.trim() || "Preview"}
          </span>
        </div>

        {/* The blast radius, stated before saving rather than after —
              the palette is shared, so an edit is never local. */}
        {isEdit && (editing?.usageCount ?? 0) > 0 && (
          <p className="text-xs text-muted-foreground">
            Used by {editing?.usageCount} product option
            {editing?.usageCount === 1 ? "" : "s"}. Saving updates all of them.
          </p>
        )}
      </div>

      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button
          onClick={submit}
          disabled={!canSubmit}
          isLoading={busy}
          busyLabel={isEdit ? "Saving" : "Adding"}
          doneLabel={isEdit ? "Saved" : "Added"}
          isDone={saved.isDone}
        >
          {isEdit ? "Save" : "Add colour"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
