"use client";

import { useState } from "react";
import { FormModal } from "@/shared/ui/form-modal";
import { Textarea } from "@/shared/ui/textarea";
import {
  useRunTransferStep,
  type TransferStep,
} from "../hooks/use-transfer-steps";

const COPY: Partial<
  Record<
    TransferStep,
    { title: string; description: string; submit: string; label: string }
  >
> = {
  accept: {
    title: "Accept this request?",
    description:
      "It becomes a draft you can change before you dispatch it. No stock moves yet.",
    submit: "Accept",
    label: "Note (optional)",
  },
  decline: {
    title: "Decline this request?",
    description: "Whoever asked sees the reason.",
    submit: "Decline",
    label: "Reason",
  },
  cancel: {
    title: "Cancel this transfer?",
    description: "Nothing has moved, so no stock changes.",
    submit: "Cancel transfer",
    label: "Reason (optional)",
  },
  recall: {
    title: "Recall this transfer?",
    description:
      "Everything dispatched goes back into stock at the origin, and the transfer is cancelled.",
    submit: "Recall",
    label: "Reason (optional)",
  },
};

/** Confirms a step that takes no quantities, with a note or reason. */
export function TransferReasonModal({
  transferId,
  step,
  onClose,
}: {
  transferId: string;
  step: "accept" | "decline" | "cancel" | "recall" | null;
  onClose: () => void;
}) {
  const run = useRunTransferStep();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const copy = step ? COPY[step] : null;

  const close = () => {
    if (isSubmitting) return;
    setReason("");
    setError(null);
    onClose();
  };

  return (
    <FormModal
      open={!!step}
      onClose={close}
      title={copy?.title ?? ""}
      description={copy?.description}
      submitLabel={copy?.submit}
      cancelLabel="Back"
      isSubmitting={isSubmitting}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!step) return;
        setIsSubmitting(true);
        setError(null);
        try {
          await run(transferId, step, { reason: reason.trim() || undefined });
          setReason("");
          onClose();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setIsSubmitting(false);
        }
      }}
    >
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="transfer-reason">
          {copy?.label}
        </label>
        <Textarea
          id="transfer-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          maxLength={1000}
          disabled={isSubmitting}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </FormModal>
  );
}
