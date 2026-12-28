"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDone } from "@/shared/hooks/use-done";
import { FormModal } from "@/shared/ui/form-modal";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useSendQuoteToCustomer } from "../hooks/use-quotes";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  /** The quote's Bill To email, filled in to start with. */
  defaultEmail: string;
};

export function SendQuoteModal({
  open,
  onClose,
  quoteId,
  defaultEmail,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const send = useSendQuoteToCustomer(session, axios);
  const sent = useDone();

  const [toEmail, setToEmail] = useState(defaultEmail);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    sent.clear();
    setToEmail(defaultEmail);
    setMessage("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const to = toEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setError("Enter a valid email address");
      return;
    }

    try {
      await send.mutateAsync({
        quoteId,
        toEmail: to,
        message: message.trim() || undefined,
      });
      sent.show(handleClose);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  return (
    <FormModal
      open={open}
      title="Send Quote"
      description="The customer gets the quote PDF by email, attached and as a link."
      mode="create"
      onClose={handleClose}
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      isSubmitting={send.isPending}
      submitLabel="Send quote"
      busyLabel="Sending"
      doneLabel="Sent"
      isDone={sent.isDone}
      contentClassName="max-w-md"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="send-quote-to">To</Label>
          <Input
            id="send-quote-to"
            type="email"
            value={toEmail}
            disabled={send.isPending}
            onChange={(e) => {
              setToEmail(e.target.value);
              setError(null);
            }}
            placeholder="customer@example.com"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="send-quote-message">Message (optional)</Label>
          <Textarea
            id="send-quote-message"
            value={message}
            disabled={send.isPending}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. As discussed, here is the quote for the bed linen."
            rows={4}
            maxLength={2000}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </FormModal>
  );
}
