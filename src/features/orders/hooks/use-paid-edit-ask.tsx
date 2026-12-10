"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  BelowPaidError,
  OrderWillOweError,
  type PaidEditFlags,
} from "../lib/below-paid";
import { ConfirmOrderActionDialog } from "../ui/confirm-order-action-dialog";

type Ask = {
  title: string;
  description: string;
  confirmLabel: string;
  run: () => Promise<unknown>;
  done: string;
  after?: () => void;
};

type Options = {
  /** The edit as it reads in a sentence: "That discount". */
  subject: string;
  /** Shown once it's saved. */
  done: string;
  /** Runs once it's saved, asked or not. */
  after?: () => void;
};

/**
 * Discount, shipping and delivery-fee changes on an order that's been paid
 * (or part paid). The server refuses one that moves the total past what's
 * been paid, with the amounts; this asks, then sends it again with the
 * answer:
 * - below what's paid: the difference goes on the customer's store credit.
 *   Money is never paid back.
 * - above what's paid: the order goes back to awaiting payment for the
 *   difference.
 */
export function usePaidEditAsk({
  currency,
  hasCustomer,
}: {
  currency?: string;
  hasCustomer: boolean;
}) {
  const { money } = useFormatMoney();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const m = (minor: number) => money(minor / 100, currency);

  /**
   * Saves the edit. Resolves true once saved, or false when it's waiting
   * on the question; any other failure is thrown for the form to show.
   */
  const attempt = async (
    call: (flags: PaidEditFlags) => Promise<unknown>,
    { subject, done, after }: Options,
  ): Promise<boolean> => {
    try {
      await call({});
      toast.success(done);
      after?.();
      return true;
    } catch (e) {
      if (e instanceof BelowPaidError) {
        if (!hasCustomer) {
          throw new Error(
            `${subject} takes the order below the ${m(e.paidMinor)} already paid. Add a customer to the order first: the ${m(e.extraMinor)} difference is kept as their store credit.`,
          );
        }
        setError(null);
        setAsk({
          title: "Keep the difference as store credit?",
          description: `${subject} takes the order to ${m(e.totalMinor)}, below the ${m(e.paidMinor)} already paid. The ${m(e.extraMinor)} difference goes on the customer's store credit to spend next time. No money is paid back.`,
          confirmLabel: "Keep as store credit",
          run: () => call({ keepExtraAsCredit: true }),
          done: `${done}; ${m(e.extraMinor)} kept as store credit`,
          after,
        });
        return false;
      }
      if (e instanceof OrderWillOweError) {
        setError(null);
        setAsk({
          title: `Leave the order owing ${m(e.owedMinor)}?`,
          description: `${subject} takes the order to ${m(e.totalMinor)}, above the ${m(e.paidMinor)} already paid, so it goes back to awaiting payment for the ${m(e.owedMinor)} difference. Take it with Record Payment: store credit, cash or any other way.`,
          confirmLabel: "Save change",
          run: () => call({ acceptOwing: true }),
          done: `${done}; the order now owes ${m(e.owedMinor)}`,
          after,
        });
        return false;
      }
      throw e;
    }
  };

  const dialog = (
    <ConfirmOrderActionDialog
      open={!!ask}
      onOpenChange={(open) => {
        if (!open && !busy) setAsk(null);
      }}
      title={ask?.title ?? ""}
      description={ask?.description ?? ""}
      confirmLabel={ask?.confirmLabel ?? ""}
      isLoading={busy}
      error={error}
      onConfirm={async () => {
        if (!ask) return;
        setBusy(true);
        setError(null);
        try {
          await ask.run();
          toast.success(ask.done);
          setAsk(null);
          ask.after?.();
        } catch (e) {
          setError((e as Error).message ?? "Couldn't change the order.");
        } finally {
          setBusy(false);
        }
      }}
    />
  );

  return { attempt, dialog, asking: !!ask };
}
