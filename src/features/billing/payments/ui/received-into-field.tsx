"use client";

import { useEffect, useMemo } from "react";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  useListBankAccounts,
  type BankAccount,
} from "@/features/settings/bank-accounts/hooks/use-bank-accounts";

const CARD = new Set(["pos", "card_manual"]);
const TRANSFER = new Set(["bank_transfer"]);
/** Methods whose money lands in one of the merchant's bank accounts. Cash,
 * store credit and online payments don't. */
const BANKED = new Set([...CARD, ...TRANSFER, "other"]);

/**
 * The account the server would pick if none is sent: card to the account
 * marked for card payments, transfer to the checkout account, the store's
 * own before a company-wide one.
 */
function defaultAccount(accounts: BankAccount[], method: string) {
  const role = CARD.has(method)
    ? (a: BankAccount) => a.defaultForCard
    : TRANSFER.has(method)
      ? (a: BankAccount) => a.usableForCheckout
      : null;
  if (!role) return null;
  return (
    accounts
      .filter(role)
      .sort(
        (a, b) =>
          Number(a.storeId === null) - Number(b.storeId === null) ||
          a.sortOrder - b.sortOrder ||
          a.createdAt.localeCompare(b.createdAt),
      )[0] ?? null
  );
}

/**
 * "Received into": which bank account a payment went into.
 *
 * Filled with the default for the method each time the method changes, so
 * staff only touch it when the money went somewhere unusual, such as a
 * customer who transferred to a second bank. Hidden for methods that never
 * reach a bank, and for merchants with no accounts.
 */
export function ReceivedIntoField({
  open,
  storeId,
  method,
  value,
  onChange,
  disabled,
}: {
  /** Whether the form is showing; accounts load only then. */
  open: boolean;
  storeId?: string | null;
  method: string;
  value: string | null;
  onChange: (bankAccountId: string | null) => void;
  disabled?: boolean;
}) {
  const banked = BANKED.has(method);
  const { data: accounts = [] } = useListBankAccounts({
    storeId,
    enabled: open && banked,
  });

  // Without a store, only company-wide accounts: another store's would be
  // refused.
  const usable = useMemo(
    () => (storeId ? accounts : accounts.filter((a) => a.storeId === null)),
    [accounts, storeId],
  );
  const fallback = banked ? (defaultAccount(usable, method)?.id ?? null) : null;

  useEffect(() => {
    if (open) onChange(fallback);
    // onChange is a state setter from the parent; re-running on its
    // identity would undo a pick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, method, fallback]);

  if (!banked || usable.length === 0) return null;

  const noCardAccount = CARD.has(method) && !fallback;

  return (
    <div className="space-y-2">
      <Label>Received into</Label>
      <Select
        value={value ?? ""}
        onValueChange={(v) => onChange(v || null)}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Choose an account" />
        </SelectTrigger>
        <SelectContent>
          {usable.map((a) => (
            <SelectItem key={a.id} value={a.id}>
              {a.label}
              <span className="text-muted-foreground">
                {" "}
                · {a.bankName} ••••{a.accountNumber.slice(-4)}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {noCardAccount && (
        <p className="text-xs text-muted-foreground">
          Turn on Card payments for an account in Settings → Bank accounts to
          fill this in for card payments.
        </p>
      )}
    </div>
  );
}
