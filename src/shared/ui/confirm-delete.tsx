"use client";

import * as React from "react";
import { isAxiosError } from "axios";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useDone } from "@/shared/hooks/use-done";
import { rowLeaves } from "@/shared/lib/row-leaves";
import { extractErrorMessage } from "@/shared/utils/error-handler";

type ConfirmDeleteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;

  label?: string;
  busyLabel?: string;
  doneLabel?: string;

  /** Does the delete, and throws if it didn't work. Refresh nothing here:
   *  the row would go, and this box with it, before "Deleted" is read. */
  onConfirm: () => Promise<unknown>;
  /** Once the box has closed and the row has gone: refresh the list. */
  onDeleted?: () => void;
  /** The key given to leavingRow() on the row this deletes. */
  rowKey?: string;
  /** `onDeleted` opens another page: the box says "Deleted" until then. */
  leavesPage?: boolean;
  /** For the ones that matter most: this has to be typed first. */
  requireText?: string;
};

/**
 * The box that asks before something is deleted. Its button says what
 * happened ("Deleting", "Deleted"), so there's no toast, and a delete that
 * fails says why in the box and can be tried again.
 */
export function ConfirmDelete({
  open,
  onOpenChange,
  title,
  description,
  label = "Delete",
  busyLabel = "Deleting",
  doneLabel = "Deleted",
  onConfirm,
  onDeleted,
  rowKey,
  leavesPage = false,
  requireText,
}: ConfirmDeleteProps) {
  const done = useDone();
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [typed, setTyped] = React.useState("");

  // Most callers forget what was being deleted as the box closes; it keeps
  // its words while it fades.
  const [words, setWords] = React.useState({ title, description });
  if (
    open &&
    !isBusy &&
    !done.isDone &&
    (words.title !== title || words.description !== description)
  ) {
    setWords({ title, description });
  }

  // Deleted, and the list not told yet. If this goes first (the page
  // changed, the list refreshed by itself), it's told then.
  const untold = React.useRef<(() => void) | null>(null);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      untold.current?.();
      untold.current = null;
    };
  }, []);

  const close = () => {
    setError(null);
    setTyped("");
    onOpenChange(false);
  };

  const finish = () => {
    const tell = untold.current;
    if (!tell) return;
    untold.current = null;
    if (leavesPage) return tell();
    close();
    void rowLeaves(rowKey).then(tell);
  };

  const run = async () => {
    if (isBusy || done.isDone) return;
    setIsBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setIsBusy(false);
      setError(
        isAxiosError(e) && !e.response
          ? `It wasn't ${doneLabel.toLowerCase()}. Check your connection and try again.`
          : e instanceof Error && !isAxiosError(e)
            ? e.message
            : extractErrorMessage(e),
      );
      return;
    }
    if (!mounted.current) return onDeleted?.();
    setIsBusy(false);
    untold.current = onDeleted ?? (() => {});
    if (leavesPage) done.leave(finish);
    else done.show(finish);
  };

  const needsText = !!requireText && typed.trim() !== requireText;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (next || isBusy) return;
        if (!done.isDone) return close();
        // Dismissed while it says "Deleted": no need to wait.
        if (leavesPage) return;
        done.clear();
        finish();
      }}
    >
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>{words.title}</AlertDialogTitle>
          <AlertDialogDescription>{words.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {requireText && (
          <label className="block text-sm">
            <span>
              Type <span className="font-mono">{requireText}</span> to confirm.
            </span>
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requireText}
              disabled={isBusy || done.isDone}
              className="mt-2"
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy || done.isDone}>
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void run()}
            disabled={needsText}
            isLoading={isBusy}
            isDone={done.isDone}
            busyLabel={busyLabel}
            doneLabel={doneLabel}
          >
            {error ? "Try again" : label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
