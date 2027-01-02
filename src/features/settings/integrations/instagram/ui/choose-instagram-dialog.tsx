"use client";

import * as React from "react";
import type { UseMutationResult } from "@tanstack/react-query";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { useDone } from "@/shared/hooks/use-done";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type { InstagramChoice } from "../hooks/use-instagram";

/** Several accounts were shared on Meta's page: which is this store's? */
export function ChooseInstagramDialog({
  choice,
  onClose,
  choose,
}: {
  choice: InstagramChoice | null;
  onClose: () => void;
  choose: UseMutationResult<void, Error, { choice: string; accountId: string }>;
}) {
  const done = useDone();
  const [accountId, setAccountId] = React.useState("");

  const connect = () => {
    if (!choice || !accountId) return;
    choose.mutate(
      { choice: choice.choice, accountId },
      { onSuccess: () => done.show(onClose) },
    );
  };

  return (
    <Dialog open={!!choice} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Which account is this store&apos;s?</DialogTitle>
          <DialogDescription>
            You shared more than one on Meta&apos;s page. Each store connects
            one.
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={accountId}
          onValueChange={setAccountId}
          className="gap-2"
        >
          {choice?.accounts.map((a) => (
            <label
              key={a.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-primary"
            >
              <RadioGroupItem value={a.id} />
              {a.username ? `@${a.username}` : `Account ${a.id}`}
            </label>
          ))}
        </RadioGroup>
        {choose.error && (
          <p role="alert" className="text-[13px] text-destructive">
            {extractErrorMessage(choose.error)}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={connect}
            disabled={!accountId}
            isLoading={choose.isPending}
            busyLabel="Connecting"
            doneLabel="Connected"
            isDone={done.isDone}
          >
            Connect
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
