"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import { Textarea } from "@/shared/ui/textarea";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { BankCombobox } from "./bank-combobox";

import {
  BankAccountSchema,
  EMPTY_BANK_ACCOUNT,
  type BankAccountValues,
} from "../schema/bank-account.schema";
import {
  useListBankAccounts,
  useCreateBankAccount,
  useUpdateBankAccount,
  useListBanks,
  useResolveAccount,
} from "../hooks/use-bank-accounts";

const ACCOUNT_NUMBER_LENGTH = 10;

export function BankAccountFormClient({ accountId }: { accountId?: string }) {
  const router = useRouter();
  const isEdit = !!accountId;
  const { activeStoreId, activeStoreCurrency } = useStoreScope();

  // Same scope as the list page, so an account opened from it is always
  // found here — a different scope would render "not found" for a row the
  // merchant just clicked.
  // isPending covers the wait for the store as well as the fetch.
  const { data: accounts = [], isPending: isLoading } = useListBankAccounts({
    storeId: activeStoreId,
    enabled: !!activeStoreId,
  });
  const existing = useMemo(
    () => (isEdit ? accounts.find((a) => a.id === accountId) : undefined),
    [accounts, accountId, isEdit],
  );

  const saved = useDone();
  const createMut = useCreateBankAccount();
  const updateMut = useUpdateBankAccount();
  const resolveMut = useResolveAccount();

  // An account keeps the currency it was created with; a new one takes the
  // active store's.
  const currency = existing?.currency ?? activeStoreCurrency;
  const { data: banks = [], isLoading: loadingBanks } = useListBanks(currency);

  /**
   * Whether this currency can be verified at all.
   *
   * Paystack lists 283 banks for NGN and none for GBP, so an empty list is
   * the signal to fall back to a typed bank name rather than an error. A UK
   * merchant must still be able to save an account — it appears on invoices
   * and in booking deposit emails, neither of which involve Paystack.
   */
  const canVerify = !loadingBanks && banks.length > 0;

  const form = useForm<BankAccountValues>({
    resolver: zodResolver(BankAccountSchema),
    defaultValues: EMPTY_BANK_ACCOUNT,
  });

  const [resolveError, setResolveError] = useState<string | null>(null);

  // Which account currently receives checkout payments, so the toggle can
  // say what enabling it will displace.
  const currentCheckoutAccount = useMemo(
    () => accounts.find((a) => a.usableForCheckout) ?? null,
    [accounts],
  );

  // The card account, for the same "moves it from" line.
  const currentCardAccount = useMemo(
    () => accounts.find((a) => a.defaultForCard) ?? null,
    [accounts],
  );

  // Who inherits the role if this account gives it up — same order the
  // server promotes by (sortOrder, then age).
  const nextCheckoutAccount = useMemo(
    () =>
      accounts
        .filter((a) => a.id !== existing?.id)
        .sort(
          (a, b) =>
            a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt),
        )[0] ?? null,
    [accounts, existing?.id],
  );

  useEffect(() => {
    if (!isEdit || !existing) return;
    form.reset({
      id: existing.id,
      label: existing.label,
      bankCode: existing.bankCode,
      bankName: existing.bankName,
      accountNumber: existing.accountNumber,
      sortCode: existing.sortCode ?? "",
      accountName: existing.accountName,
      verified: !!existing.verifiedAt,
      tin: existing.tin ?? "",
      usableForInvoice: existing.usableForInvoice,
      usableForCheckout: existing.usableForCheckout,
      defaultForCard: !!existing.defaultForCard,
      instructions: existing.instructions ?? "",
      requireProof: existing.requireProof,
    });
  }, [existing, isEdit, form]);

  const bankCode = form.watch("bankCode");
  const accountNumber = form.watch("accountNumber");
  const verified = form.watch("verified");
  const accountName = form.watch("accountName");

  // Resolve as soon as both parts are present, so the merchant sees whose
  // account it is before saving rather than after a rejected submit.
  useEffect(() => {
    if (!canVerify) return;

    // Don't re-resolve an account that's already saved and unchanged. It
    // was verified when it was created, and re-running on mount meant a
    // slow or failing Paystack call cleared `verified` and left
    // `accountName` empty — a required field the merchant can't type into,
    // since it's display-only on the verified path. Editing failed
    // validation with nothing on screen to explain it.
    const unchanged =
      existing?.accountNumber === accountNumber &&
      existing?.bankCode === bankCode;
    if (unchanged) return;

    if (!bankCode || accountNumber.length !== ACCOUNT_NUMBER_LENGTH) {
      form.setValue("verified", false);
      return;
    }

    let cancelled = false;
    setResolveError(null);

    resolveMut
      .mutateAsync({ accountNumber, bankCode })
      .then((r) => {
        if (cancelled) return;
        if (r.accountName) {
          form.setValue("accountName", r.accountName);
          form.setValue("verified", true);
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        form.setValue("verified", false);
        setResolveError(
          (e as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ??
            "Couldn't find that account. Check the number and bank.",
        );
      });

    return () => {
      cancelled = true;
    };
    // resolveMut has an unstable identity; depending on it would re-run this
    // on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankCode, accountNumber, canVerify, existing]);

  const onSubmit = async (values: BankAccountValues) => {
    const payload = {
      label: values.label.trim(),
      bankName: values.bankName.trim(),
      bankCode: values.bankCode ?? null,
      accountName: values.accountName.trim(),
      accountNumber: values.accountNumber.trim(),
      sortCode: values.sortCode?.trim() || null,
      verified: !!values.verified,
      tin: values.tin?.trim() || null,
      usableForInvoice: values.usableForInvoice,
      usableForCheckout: values.usableForCheckout,
      defaultForCard: values.defaultForCard,
      instructions: values.instructions?.trim() || null,
      requireProof: values.requireProof,
    };

    try {
      if (isEdit && accountId) {
        await updateMut.mutateAsync({ id: accountId, ...payload });
      } else {
        // Added to the store being looked at; each store has its own.
        if (!activeStoreId) {
          toast.error("Your store is still loading. Try again in a moment.");
          return;
        }
        await createMut.mutateAsync({ ...payload, storeId: activeStoreId });
      }
      saved.leave(() => router.push("/settings/bank-accounts"));
    } catch (e: unknown) {
      toast.error(
        (e as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Couldn't save that account",
      );
    }
  };

  const isSubmitting = createMut.isPending || updateMut.isPending;

  if (isEdit && isLoading) return <Loading />;

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton
        href="/settings/bank-accounts"
        label="Back to bank accounts"
      />
      <PageHeader title={isEdit ? "Edit bank account" : "Add bank account"} />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 space-y-9 pb-6"
        >
          <SettingsGroup
            title="The account"
            description="Customers are shown exactly what you enter here."
          >
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Label</FormLabel>
                  <FormControl>
                    <Input placeholder="Main account" {...field} />
                  </FormControl>
                  <SettingsHint>
                    Only you see this. It helps tell accounts apart.
                  </SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Bank: a list where Paystack covers the currency, free text
                where it doesn't. */}
            {canVerify ? (
              <FormField
                control={form.control}
                name="bankCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Bank</FormLabel>
                    <FormControl>
                      <BankCombobox
                        banks={banks}
                        value={field.value ?? null}
                        isLoading={loadingBanks}
                        onChange={(bank) => {
                          field.onChange(bank.code);
                          // The name is what appears on invoices and in
                          // deposit emails, so it's stored alongside the code
                          // rather than looked up again at render time.
                          form.setValue("bankName", bank.name);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="bankName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Bank</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Monzo, Barclays" {...field} />
                    </FormControl>
                    <SettingsHint>
                      We can only check Nigerian banks, so please double-check
                      these details.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="accountNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Account number</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="0123456789"
                      {...field}
                      onChange={(e) =>
                        field.onChange(
                          canVerify
                            ? e.target.value.replace(/\D/g, "")
                            : e.target.value,
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Sort code, only where Paystack verification isn't available.
                A Nigerian NUBAN needs no equivalent, but a UK customer can't
                make a transfer without one — and this is what appears in a
                booking deposit email. */}
            {!canVerify && (
              <FormField
                control={form.control}
                name="sortCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sort code</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="00-00-00"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <SettingsHint>
                      Shown to customers paying by transfer.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Resolved name, or the typed one where verification isn't
                available. */}
            {canVerify ? (
              <div className="grid gap-2">
                <p className="mt-2 mb-1.5 text-sm leading-none font-medium">
                  Account name
                </p>
                {resolveMut.isPending ? (
                  <p className="flex min-h-10 items-center text-sm text-muted-foreground">
                    Checking the account…
                  </p>
                ) : verified && accountName ? (
                  <div className="flex min-h-10 items-center justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                    <span className="font-medium">{accountName}</span>
                    <Badge variant="success">Verified</Badge>
                  </div>
                ) : resolveError ? (
                  <p className="flex min-h-10 items-center text-sm text-destructive">
                    {resolveError}
                  </p>
                ) : (
                  <p className="flex min-h-10 items-center text-sm text-muted-foreground">
                    Pick a bank and enter the account number to see the name.
                  </p>
                )}
              </div>
            ) : (
              <FormField
                control={form.control}
                name="accountName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Account name</FormLabel>
                    <FormControl>
                      <Input placeholder="The name on the account" {...field} />
                    </FormControl>
                    <SettingsHint>
                      The person or business the account belongs to.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="tin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tax ID (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <SettingsHint>Printed on invoices.</SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Where it's used"
            description="Checkout and card payments each go to one account at a time."
          >
            <SwitchRows>
              <FormField
                control={form.control}
                name="usableForInvoice"
                render={({ field }) => (
                  <SwitchRow
                    label="Invoices and quotes"
                    description="You can pick it when you send an invoice."
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />

              <FormField
                control={form.control}
                name="usableForCheckout"
                render={({ field }) => (
                  <SwitchRow
                    label="Checkout and bookings"
                    description={
                      <>
                        Shown to customers paying by bank transfer.
                        {/* The toggle reads like an independent setting, but
                            only one account can hold this — so say what
                            turning it on actually does rather than letting a
                            merchant discover their other account went
                            quiet. */}
                        {currentCheckoutAccount &&
                          currentCheckoutAccount.id !== existing?.id && (
                            <>
                              {" "}
                              Turning this on moves it from{" "}
                              <span className="font-medium text-foreground">
                                {currentCheckoutAccount.label}
                              </span>
                              .
                            </>
                          )}
                      </>
                    }
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  >
                    {/* Turning the only checkout account off doesn't leave
                        checkout with nothing — another account takes over —
                        but a merchant shouldn't have to find that out by
                        testing it. */}
                    {existing?.usableForCheckout && !field.value && (
                      <SettingsHint className="mt-2 text-foreground">
                        {nextCheckoutAccount
                          ? `Bank transfer will move to ${nextCheckoutAccount.label}.`
                          : "This is your only account, so it will stay in use for checkout."}
                      </SettingsHint>
                    )}
                  </SwitchRow>
                )}
              />

              <FormField
                control={form.control}
                name="defaultForCard"
                render={({ field }) => (
                  <SwitchRow
                    label="Card payments"
                    description={
                      <>
                        Card payments taken on your POS machine are recorded as
                        paid into this account.
                        {currentCardAccount &&
                          currentCardAccount.id !== existing?.id && (
                            <>
                              {" "}
                              Turning this on moves it from{" "}
                              <span className="font-medium text-foreground">
                                {currentCardAccount.label}
                              </span>
                              .
                            </>
                          )}
                      </>
                    }
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </SwitchRows>
          </SettingsGroup>

          {form.watch("usableForCheckout") && (
            <SettingsGroup
              title="Paying by transfer"
              description="What customers see and do when they choose bank transfer."
            >
              <FormField
                control={form.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem className="col-span-full">
                    <FormLabel>Instructions (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Anything the customer should include, like using their order number as the reference."
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <SwitchRows>
                <FormField
                  control={form.control}
                  name="requireProof"
                  render={({ field }) => (
                    <SwitchRow
                      label="Ask for proof of payment"
                      description="Customers upload a receipt after transferring."
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </SwitchRows>
            </SettingsGroup>
          )}

          <FormActionBar>
            <Button
              type="submit"
              isLoading={isSubmitting}
              busyLabel={isEdit ? "Saving" : "Adding"}
              doneLabel={isEdit ? "Saved" : "Added"}
              isDone={saved.isDone}
            >
              {isEdit ? "Save changes" : "Add account"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/settings/bank-accounts")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}
