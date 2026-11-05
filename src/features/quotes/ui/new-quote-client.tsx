"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { ChevronDown, Plus, Search, X } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { cn } from "@/lib/utils";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import {
  VariantPickerSheet,
  type PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { useCreateQuote } from "../hooks/use-quotes";
import {
  type CreateQuoteFormValues,
  createQuoteSchema,
} from "../schema/quote.schema";

const QUOTES_HREF = "/sales/rfqs";

/** Compact inline field, like the quote page's quantity cell. */
const FIELD =
  "rounded-md border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

type Line = {
  variantId: string;
  productName: string | null;
  title: string | null;
  imageUrl: string | null;
  quantity: number;
  /** The product's price, which the quote starts from. */
  price: number | null;
};

const variantLabel = (title?: string | null) =>
  title && title !== "Default Title" ? title : null;

function MetaRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-4 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="text-sm tabular-nums">{children}</dd>
    </div>
  );
}

/**
 * Its own page rather than a sheet, laid out like the quote page it
 * creates: who it's for and the quote's details in a band, the items
 * table, then the note and terms beside the total. Items start at their
 * product's price; prices, tax and discounts are set on the quote page.
 */
export function NewQuotePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const { stores } = useStores();
  const currency =
    stores.find((s) => s.id === activeStoreId)?.defaultCurrency ?? "NGN";

  const [lines, setLines] = useState<Line[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<CreateQuoteFormValues>({
    resolver: zodResolver(createQuoteSchema),
    defaultValues: {
      storeId: activeStoreId ?? "",
      customerId: null,
      customerName: "",
      customerEmail: "",
      customerNote: "",
      paymentTerms: "",
    },
  });
  const createQuote = useCreateQuote(session, axios);
  const [customerId, customerName] = useWatch({
    control: form.control,
    name: ["customerId", "customerName"],
  });

  const subtotal = lines.reduce((s, l) => s + (l.price ?? 0) * l.quantity, 0);

  const updateLines: typeof setLines = (next) => {
    setSubmitError(null);
    setLines(next);
  };

  const handlePick = (picked: PickedItem[]) => {
    updateLines((prev) => {
      const next = [...prev];
      for (const p of picked) {
        const i = next.findIndex((l) => l.variantId === p.variantId);
        if (i >= 0) {
          next[i] = { ...next[i], quantity: next[i].quantity + p.quantity };
          continue;
        }
        next.push({
          variantId: p.variantId,
          productName: p.productName ?? null,
          title: p.title ?? null,
          imageUrl: p.imageUrl ?? null,
          quantity: p.quantity,
          price: p.unitPrice != null ? Number(p.unitPrice) : null,
        });
      }
      return next;
    });
    setPickerOpen(false);
  };

  const setQuantity = (variantId: string, quantity: number) =>
    updateLines((prev) =>
      prev.map((l) => (l.variantId === variantId ? { ...l, quantity } : l)),
    );
  const remove = (variantId: string) =>
    updateLines((prev) => prev.filter((l) => l.variantId !== variantId));

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const created = await createQuote.mutateAsync({
        ...values,
        storeId: activeStoreId ?? values.storeId,
        meta: { isAdmin: true },
        items: lines.map((l) => ({
          variantId: l.variantId,
          name: l.productName ?? l.title ?? "Item",
          variantLabel: variantLabel(l.title),
          imageUrl: l.imageUrl,
          quantity: l.quantity,
        })),
      });
      router.push(`/sales/rfqs/${created.id}`);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  });

  const name = (l: Line) => l.productName ?? l.title ?? "Product";

  return (
    <section className="space-y-6">
      <BackButton href={QUOTES_HREF} label="Back to quotes" />
      <PageHeader title="New quote" />

      <Form {...form}>
        <form onSubmit={onSubmit}>
          {/* Invoice-style band, as on the quote page: who it's for on the
              left, the quote's own details on the right. */}
          <div className="-mx-3 grid gap-8 border-y bg-muted/30 px-3 py-6 sm:-mx-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Bill to
              </div>
              <div className="mt-2 max-w-md">
                <AdminCustomerCombobox
                  storeId={activeStoreId}
                  value={customerId ?? ""}
                  onChange={(id) => form.setValue("customerId", id || null)}
                  onSelectCustomer={(customer) => {
                    // A linked customer fills the name and email; clearing
                    // it leaves what's typed.
                    if (!customer) return;
                    const n =
                      customer.displayName ??
                      [customer.firstName, customer.lastName]
                        .filter(Boolean)
                        .join(" ");
                    form.setValue("customerName", n || "", {
                      shouldValidate: true,
                    });
                    form.setValue("customerEmail", customer.email ?? "", {
                      shouldValidate: true,
                    });
                  }}
                  allowAddNew
                  trigger={
                    <button
                      type="button"
                      aria-label={
                        customerId ? "Change customer" : "Link a customer"
                      }
                      className="flex h-10 w-full items-stretch overflow-hidden rounded-md border bg-background text-left text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <span className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3">
                        <span
                          className={cn(
                            "truncate",
                            !customerId && "text-muted-foreground",
                          )}
                        >
                          {customerId
                            ? customerName || "Linked customer"
                            : "Link a customer from your list"}
                        </span>
                        <ChevronDown className="size-4 shrink-0 opacity-50" />
                      </span>
                      <span className="flex w-10 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                        <Search className="size-5" />
                      </span>
                    </button>
                  }
                />
              </div>

              <div className="mt-4 grid max-w-2xl gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="John Smith"
                          className="h-9 md:h-9 bg-background"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="customer@email.com"
                          className="h-9 md:h-9 bg-background"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <dl className="divide-y lg:border-l lg:pl-8">
              <MetaRow label="Quote">
                <span className="text-muted-foreground">
                  Numbered when saved
                </span>
              </MetaRow>
              <MetaRow label="Date">{format(new Date(), "d MMM yyyy")}</MetaRow>
              <MetaRow label="Status">New</MetaRow>
            </dl>
          </div>

          <div className="space-y-4 py-6">
            {/* Boxed like the quote page's items table. */}
            <div className="overflow-hidden rounded-md border">
              <div className="border-b bg-muted/40 px-4 py-3">
                <h3 className="text-base font-semibold">
                  Items
                  <span className="ml-2 font-normal text-muted-foreground">
                    {lines.length}
                  </span>
                </h3>
              </div>

              {lines.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                  No items yet. Add a row to start pricing this quote.
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[600px] text-sm">
                      <thead>
                        <tr className="border-b text-xs font-semibold uppercase tracking-wide text-muted-foreground [&>th:not(:last-child)]:border-r">
                          <th className="px-4 py-2.5 text-left">
                            Item Details
                          </th>
                          <th className="w-28 px-2 py-2.5 text-center">
                            Quantity
                          </th>
                          <th className="w-36 px-2 py-2.5 text-right">Rate</th>
                          <th className="w-36 px-4 py-2.5 text-right">
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {lines.map((l) => (
                          <tr
                            key={l.variantId}
                            className="group align-middle [&>td:not(:last-child)]:border-r"
                          >
                            <td className="px-4 py-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-medium">{name(l)}</div>
                                  {variantLabel(l.title) && (
                                    <div className="text-xs text-muted-foreground">
                                      {variantLabel(l.title)}
                                    </div>
                                  )}
                                </div>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="h-5 w-5 shrink-0 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                                  onClick={() => remove(l.variantId)}
                                  aria-label={`Remove ${name(l)}`}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                            <td className="px-2 py-2 text-center">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                value={l.quantity}
                                onChange={(e) => {
                                  const q = Math.trunc(Number(e.target.value));
                                  if (q >= 1) setQuantity(l.variantId, q);
                                }}
                                aria-label={`Quantity of ${name(l)}`}
                                className={cn(FIELD, "h-8 w-16 text-center")}
                              />
                            </td>
                            <td className="px-2 py-2 text-right tabular-nums">
                              {l.price != null ? money(l.price, currency) : "—"}
                            </td>
                            <td className="px-4 py-2 text-right font-medium tabular-nums">
                              {l.price != null
                                ? money(l.price * l.quantity, currency)
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Phone: one card per line, as on the quote page. */}
                  <div className="divide-y md:hidden">
                    {lines.map((l) => (
                      <div key={l.variantId} className="space-y-3 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-medium">
                              {name(l)}
                            </div>
                            {variantLabel(l.title) && (
                              <div className="truncate text-xs text-muted-foreground">
                                {variantLabel(l.title)}
                              </div>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => remove(l.variantId)}
                            aria-label={`Remove ${name(l)}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={l.quantity}
                            onChange={(e) => {
                              const q = Math.trunc(Number(e.target.value));
                              if (q >= 1) setQuantity(l.variantId, q);
                            }}
                            aria-label={`Quantity of ${name(l)}`}
                            className={cn(FIELD, "h-9 w-20 text-center")}
                          />
                          <span className="text-muted-foreground">
                            × {l.price != null ? money(l.price, currency) : "—"}
                          </span>
                          <span className="font-medium tabular-nums">
                            {l.price != null
                              ? money(l.price * l.quantity, currency)
                              : "—"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setPickerOpen(true)}
                disabled={!activeStoreId}
              >
                <Plus className="text-primary" />
                Add New Row
              </Button>
            </div>

            {submitError && (
              <p className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-600">
                {submitError}
              </p>
            )}

            {/* The note and terms beside the total, as on the quote page. */}
            <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_minmax(0,36rem)]">
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="customerNote"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Note from customer</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="What the customer asked for, if anything"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="paymentTerms"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-baseline justify-between gap-4">
                        <FormLabel>Payment terms</FormLabel>
                        <span className="text-xs text-muted-foreground">
                          Printed on the quote PDF
                        </span>
                      </div>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="e.g. 50% deposit required, balance due 7 days before delivery"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="h-fit w-full min-w-0 space-y-3 rounded-lg bg-muted/40 p-3 text-sm tabular-nums sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Sub Total</span>
                  <span className="font-medium">
                    {money(subtotal, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t pt-3 font-semibold">
                  <span>Total ({currency})</span>
                  <span>{money(subtotal, currency)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Discount, shipping and tax are added on the quote.
                </p>
              </div>
            </div>
          </div>

          <FormActionBar>
            <Button type="submit" disabled={createQuote.isPending}>
              {createQuote.isPending ? "Creating…" : "Create quote"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(QUOTES_HREF)}
              disabled={createQuote.isPending}
            >
              Cancel
            </Button>
            <span className="text-sm text-muted-foreground">
              {lines.length} item{lines.length !== 1 ? "s" : ""}
              {lines.length > 0 ? ` · ${money(subtotal, currency)}` : ""}
            </span>
          </FormActionBar>
        </form>
      </Form>

      <VariantPickerSheet
        storeId={activeStoreId}
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add products"
        description={`Prices in ${currency}`}
        requireStock={false}
        submitLabel="Add"
        onSubmit={handlePick}
      />
    </section>
  );
}
