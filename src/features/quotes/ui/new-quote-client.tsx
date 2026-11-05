"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Label } from "@/shared/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { DraftLineRow } from "@/shared/ui/draft-line-row";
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

type Line = {
  variantId: string;
  productName: string | null;
  title: string | null;
  sku: string | null;
  imageUrl: string | null;
  quantity: number;
  /** The variant's price, which the quote starts from. */
  price: string;
};

const variantLabel = (title?: string | null) =>
  title && title !== "Default Title" ? title : null;

/**
 * Its own page rather than a sheet, laid out like New order: who the quote
 * is for, then its items, picked before saving. Each item starts at its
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

  const subtotal = lines.reduce(
    (s, l) => s + (Number(l.price) || 0) * l.quantity,
    0,
  );

  const handlePick = (picked: PickedItem[]) => {
    setLines((prev) => {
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
          sku: p.sku ?? null,
          imageUrl: p.imageUrl ?? null,
          quantity: p.quantity,
          price: p.unitPrice != null ? String(p.unitPrice) : "",
        });
      }
      return next;
    });
    setPickerOpen(false);
  };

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

  return (
    <div className="max-w-4xl space-y-6">
      <BackButton href={QUOTES_HREF} label="Back to quotes" />
      <h1 className="text-xl font-semibold">New quote</h1>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-8">
          <section className="space-y-4">
            <FormField
              control={form.control}
              name="customerId"
              render={({ field }) => (
                <FormItem>
                  <Label>Customer (optional)</Label>
                  <FormControl>
                    <AdminCustomerCombobox
                      storeId={activeStoreId}
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || null)}
                      onSelectCustomer={(customer) => {
                        // Picking a customer fills their name and email;
                        // clearing it leaves what's typed.
                        if (!customer) return;
                        const name =
                          customer.displayName ??
                          [customer.firstName, customer.lastName]
                            .filter(Boolean)
                            .join(" ");
                        form.setValue("customerName", name || "");
                        form.setValue("customerEmail", customer.email ?? "");
                      }}
                      placeholder="Search customers…"
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Link an existing customer, or just fill in their details
                    below.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Smith" {...field} />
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
                    <FormLabel>Customer email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="customer@email.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="customerNote"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer note</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Optional note"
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
                  <FormLabel>Payment terms</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g. 50% deposit required, balance due 7 days before delivery"
                      rows={2}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Shown on the quote PDF, e.g. deposit or payment schedule.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>

          <section className="overflow-hidden rounded-lg border">
            <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
              <h2 className="text-base font-semibold">
                Items
                {lines.length > 0 && (
                  <span className="ml-2 font-normal text-muted-foreground">
                    {lines.length}
                  </span>
                )}
              </h2>
              <Button
                type="button"
                size="sm"
                onClick={() => setPickerOpen(true)}
                disabled={!activeStoreId}
              >
                Add products
              </Button>
            </div>

            {lines.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No items yet. Add products now, or after creating the quote.
              </p>
            ) : (
              <div className="divide-y">
                {lines.map((l) => (
                  <DraftLineRow
                    key={l.variantId}
                    name={l.productName ?? l.title ?? "Product"}
                    variantTitle={variantLabel(l.title)}
                    sku={l.sku}
                    imageUrl={l.imageUrl}
                    quantity={l.quantity}
                    onQuantityChange={(quantity) =>
                      setLines((prev) =>
                        prev.map((x) =>
                          x.variantId === l.variantId ? { ...x, quantity } : x,
                        ),
                      )
                    }
                    price={l.price}
                    currency={currency}
                    onRemove={() =>
                      setLines((prev) =>
                        prev.filter((x) => x.variantId !== l.variantId),
                      )
                    }
                  />
                ))}
                <div className="flex justify-end gap-6 px-4 py-3 text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="w-32 text-right font-semibold">
                    {money(subtotal, currency)}
                  </span>
                  <span className="w-8" />
                </div>
              </div>
            )}
          </section>
          {lines.length > 0 && (
            <p className="-mt-6 text-xs text-muted-foreground">
              Prices, tax and discounts can be changed on the quote.
            </p>
          )}

          {submitError && (
            <p className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-600">
              {submitError}
            </p>
          )}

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
    </div>
  );
}
