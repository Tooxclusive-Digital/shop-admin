/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import FormError from "@/shared/ui/form-error";
import { SettingsGroup, SettingsHint } from "@/shared/ui/settings-group";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";

import {
  InvoiceBrandingSchema,
  type InvoiceBrandingValues,
} from "../schema/invoice-branding.schema";
import type { InvoiceBranding } from "../types/invoice-template.type";
import { TiptapSimple } from "@/shared/ui/tiptap-simple";

// The quote PDF's header colour when none is picked (its dark slate).
const DEFAULT_BRAND_COLOUR = "#1E293B";

export function BrandingForm({
  initial,
  onSubmit,
  loading,
  isSubmitting,
}: {
  initial: InvoiceBranding | null | undefined;
  onSubmit: (values: InvoiceBrandingValues) => Promise<void>;
  loading?: boolean;
  isSubmitting?: boolean;
}) {
  const saved = useDone();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<InvoiceBrandingValues>({
    resolver: zodResolver(InvoiceBrandingSchema),
    defaultValues: {
      templateId: null,
      logoUrl: null,
      primaryColor: null,
      supplierName: null,
      supplierAddress: null,
      supplierEmail: null,
      supplierPhone: null,
      supplierTaxId: null,
      bankDetails: { bankName: "", accountName: "", accountNumber: "" },
      footerNote: null,
    },
  });

  useEffect(() => {
    if (loading) return;

    form.reset(
      {
        templateId: initial?.templateId ?? null,
        logoUrl: initial?.logoUrl ?? null,
        primaryColor: initial?.primaryColor ?? null,
        supplierName: initial?.supplierName ?? null,
        supplierAddress: initial?.supplierAddress ?? null,
        supplierEmail: initial?.supplierEmail ?? null,
        supplierPhone: initial?.supplierPhone ?? null,
        supplierTaxId: initial?.supplierTaxId ?? null,
        bankDetails: {
          bankName: initial?.bankDetails?.bankName ?? "",
          accountName: initial?.bankDetails?.accountName ?? "",
          accountNumber: initial?.bankDetails?.accountNumber ?? "",
        },
        footerNote: initial?.footerNote ?? null,
      },
      { keepErrors: false },
    );
  }, [initial, loading, form]);

  const handleSubmit = async (values: InvoiceBrandingValues) => {
    try {
      setSubmitError(null);
      await onSubmit(values);
      saved.show();
    } catch (err: any) {
      setSubmitError(err?.message ?? "Failed to update invoice branding");
    }
  };

  return (
    <Form {...form}>
      <form className="space-y-9" onSubmit={form.handleSubmit(handleSubmit)}>
        <SettingsGroup
          stacked
          title="Your business"
          description="How you appear at the top of an invoice."
        >
          <FormField
            name="supplierName"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business name</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    placeholder="Your Company Ltd"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="supplierEmail"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Billing email</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    placeholder="billing@yourco.com"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="supplierPhone"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    placeholder="+234..."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="supplierTaxId"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tax ID</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    placeholder="TIN or VAT number"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="supplierAddress"
            control={form.control}
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    placeholder="Company address"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="primaryColor"
            control={form.control}
            render={({ field }) => {
              const hex = field.value ?? "";
              const complete = /^#[0-9a-fA-F]{6}$/.test(hex);
              return (
                <FormItem className="col-span-full">
                  <FormLabel>Brand colour</FormLabel>
                  <div className="flex items-center gap-2">
                    {/* Native on purpose, like the product colour picker: the
                        OS picker is better than anything hand-rolled. */}
                    <input
                      type="color"
                      value={complete ? hex : DEFAULT_BRAND_COLOUR}
                      onChange={(e) =>
                        field.onChange(e.target.value.toUpperCase())
                      }
                      className="size-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
                      aria-label="Pick a brand colour"
                    />
                    <div className="w-44 shrink-0">
                      <FormControl>
                        <Input
                          className="uppercase"
                          value={hex}
                          onChange={(e) => {
                            const next = e.target.value.trim();
                            field.onChange(
                              !next || next === "#"
                                ? null
                                : next.startsWith("#")
                                  ? next
                                  : `#${next}`,
                            );
                          }}
                          placeholder={DEFAULT_BRAND_COLOUR}
                          spellCheck={false}
                        />
                      </FormControl>
                    </div>
                    {hex && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => field.onChange(null)}
                      >
                        Use default
                      </Button>
                    )}
                  </div>
                  <SettingsHint>
                    Colours the item table header and the total on your quote
                    PDF. Leave it empty to keep the dark grey.
                  </SettingsHint>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        </SettingsGroup>

        <SettingsGroup
          stacked
          title="Bank details"
          description={
            <>
              Accounts for checkout, bookings and choosing on an invoice are in{" "}
              <Link
                href="/settings/bank-accounts"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Bank accounts
              </Link>
              .
            </>
          }
        >
          <FormField
            name="bankDetails.bankName"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bank name</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="bankDetails.accountNumber"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account number</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="bankDetails.accountName"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account name</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ""}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </SettingsGroup>

        <SettingsGroup
          stacked
          title="Footer note"
          description="The last lines of every invoice."
        >
          <FormField
            name="footerNote"
            control={form.control}
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormControl>
                  <TiptapSimple
                    value={field.value ?? ""}
                    onChange={(html) => field.onChange(html || null)}
                    placeholder="Thank you for your business."
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </SettingsGroup>

        <FormError message={submitError ?? undefined} />

        <FormActionBar spacerClassName="hidden">
          <Button
            type="submit"
            isLoading={isSubmitting}
            busyLabel="Saving"
            doneLabel="Saved"
            isDone={saved.isDone}
          >
            Save changes
          </Button>
        </FormActionBar>
      </form>
    </Form>
  );
}
