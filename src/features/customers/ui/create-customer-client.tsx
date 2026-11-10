"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { BackButton } from "@/shared/ui/back-button";
import PageHeader from "@/shared/ui/page-header";
import { H4 } from "@/shared/ui/typography";
import { AddressFields } from "./address-fields";
import { useCreateCustomer } from "../hooks/use-create-customer";
import type { CreateCustomerPayload } from "../hooks/use-create-customer";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Field } from "./field-row";

const LIST_HREF = "/customers";

/** True once any address field carries something worth saving. */
function startedAddress(v: {
  label?: string;
  addressee?: string;
  addressPhone?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}) {
  return [
    v.label,
    v.addressee,
    v.addressPhone,
    v.line1,
    v.line2,
    v.city,
    v.state,
    v.postalCode,
    v.country,
  ].some((f) => !!f?.trim());
}

const schema = z
  .object({
    // Optional: a walk-in or someone with no email can be added by name
    // alone. Without one they get no storefront login invite.
    email: z.email("Please enter a valid email.").optional().or(z.literal("")),
    displayName: z.string().trim().optional().or(z.literal("")),
    // The customer's company (not the address's).
    companyName: z.string().trim().optional().or(z.literal("")),
    taxId: z.string().trim().optional().or(z.literal("")),
    firstName: z.string().trim().optional().or(z.literal("")),
    lastName: z.string().trim().optional().or(z.literal("")),
    phone: z.string().trim().optional().or(z.literal("")),
    marketingOptIn: z.boolean().optional(),

    label: z.string().trim().optional().or(z.literal("")),
    addressee: z.string().trim().optional().or(z.literal("")),
    addressPhone: z.string().trim().optional().or(z.literal("")),
    isDefaultBilling: z.boolean().optional(),
    isDefaultShipping: z.boolean().optional(),
    line1: z.string().trim().optional().or(z.literal("")),
    line2: z.string().trim().optional().or(z.literal("")),
    city: z.string().trim().optional().or(z.literal("")),
    state: z.string().trim().optional().or(z.literal("")),
    postalCode: z.string().trim().optional().or(z.literal("")),
    country: z.string().trim().optional().or(z.literal("")),
    countryCode: z.string().trim().optional().or(z.literal("")),
  })
  // The address is all-or-nothing: leaving it blank is fine, but a half
  // filled one cannot be saved — an address without a city or a country
  // is not somewhere a delivery can go. Reported on the field itself so
  // the message appears where the fix is.
  // A name or an email, so the record is never blank.
  .refine(
    (v) =>
      [v.displayName, v.firstName, v.lastName, v.companyName, v.email].some(
        (x) => !!x?.trim(),
      ),
    { path: ["displayName"], message: "Enter the customer's name or email." },
  )
  .refine((v) => !startedAddress(v) || !!v.line1?.trim(), {
    path: ["line1"],
    message: "Street address is required",
  })
  .refine((v) => !startedAddress(v) || !!v.city?.trim(), {
    path: ["city"],
    message: "City is required",
  })
  .refine((v) => !startedAddress(v) || !!v.country?.trim(), {
    path: ["countryCode"],
    message: "Country is required",
  });

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  email: "",
  displayName: "",
  companyName: "",
  taxId: "",
  firstName: "",
  lastName: "",
  phone: "",
  marketingOptIn: false,
  label: "",
  addressee: "",
  addressPhone: "",
  isDefaultBilling: true,
  isDefaultShipping: true,
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  countryCode: "",
};

/**
 * Creating a customer, on a page of its own.
 *
 * A record with its own identity gets a route: /customers/new can be
 * bookmarked, shared and reloaded, survives a back button, and cannot be
 * dismissed by a stray click on a backdrop halfway through typing — none
 * of which is true of a slide-over.
 */
export function CreateCustomerClient() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const { createCustomer } = useCreateCustomer();
  const { activeStoreId } = useStoreScope();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
    mode: "onSubmit",
  });

  const submit = async (values: FormValues) => {
    setSaving(true);
    setServerError("");

    const payload: CreateCustomerPayload = {
      email: values.email?.trim().toLowerCase() || undefined,
      displayName: values.displayName?.trim() || undefined,
      companyName: values.companyName?.trim() || undefined,
      taxId: values.taxId?.trim() || undefined,
      firstName: values.firstName?.trim() || undefined,
      lastName: values.lastName?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      marketingOptIn: !!values.marketingOptIn,
      storeId: activeStoreId,
      // Sent only when filled in; the backend writes it in the same
      // transaction as the customer, so there is no half-created record
      // to clean up if the address is rejected.
      address: startedAddress(values)
        ? {
            label: values.label?.trim() || undefined,
            addressee: values.addressee?.trim() || undefined,
            line1: values.line1!.trim(),
            line2: values.line2?.trim() || undefined,
            city: values.city!.trim(),
            state: values.state?.trim() || undefined,
            postalCode: values.postalCode?.trim() || undefined,
            country: values.country!.trim(),
            // Falls back to the customer's own number, which is usually
            // the one a courier would ring anyway.
            phone:
              values.addressPhone?.trim() || values.phone?.trim() || undefined,
            isDefaultBilling: values.isDefaultBilling ?? true,
            isDefaultShipping: values.isDefaultShipping ?? true,
          }
        : undefined,
    };

    try {
      // The mutation's last argument runs only on success, so a failed
      // create leaves the merchant on their own filled-in form rather
      // than back at the list with the work gone.
      await createCustomer(payload, setServerError, undefined, () =>
        router.push(LIST_HREF),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4">
      <BackButton href={LIST_HREF} label="Back to Customers" />

      <PageHeader
        title="New customer"
        description="Add a customer to this store."
        tooltip="For someone who buys in person, by phone or over chat, so their orders, quotes and invoices are kept together. Only tick marketing opt-in if they've agreed to receive your emails."
      />

      <Form {...form}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit(submit)();
          }}
          className="max-w-3xl space-y-4 pt-2"
        >
          <H4 className="text-lg">Customer details</H4>

          {serverError ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {serverError}
            </div>
          ) : null}

          {/* Labels in a column on the left, matching the customer's own
              detail page — the two screens describe the same record. */}
          <Field label="Display name">
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input
                      autoFocus
                      placeholder="The Wheatbaker Hotel"
                      {...field}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Printed on invoices and quotes. Defaults to the
                    contact&apos;s name.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Field>

          <Field label="Company">
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input
                      placeholder="Registered or trading name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Field>

          <Field label="Contact person">
            <div className="grid gap-2 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormControl>
                      <Input placeholder="First name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormControl>
                      <Input placeholder="Last name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Field>

          <Field label="Email">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="customer@example.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Field>

          <Field label="Phone">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input placeholder="+234..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Field>

          <Field label="Tax ID">
            <FormField
              control={form.control}
              name="taxId"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input placeholder="TIN or VAT number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Field>

          <Field label="Preferences">
            <FormField
              control={form.control}
              name="marketingOptIn"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0 pt-2">
                  <FormControl>
                    <Checkbox
                      checked={!!field.value}
                      onCheckedChange={(v) => field.onChange(!!v)}
                    />
                  </FormControl>
                  <FormLabel className="text-sm font-normal">
                    Marketing opt-in
                  </FormLabel>
                </FormItem>
              )}
            />
          </Field>

          {/* Always on the page. Filling it in saves the address with the
              customer in one request; leaving it blank creates the
              customer alone, so a merchant who only has an email is not
              stopped by fields they cannot answer. */}
          <div className="space-y-3 pt-4">
            <H4 className="text-lg">Address</H4>
            <p className="-mt-2 text-sm text-muted-foreground">
              Optional — where invoices and deliveries should go.
            </p>

            <AddressFields
              form={form}
              phoneName="addressPhone"
              phonePlaceholder="Defaults to the customer's number"
            />
          </div>

          {/* Pinned: the address section makes this long enough that the
              action would otherwise sit past a scroll. */}
          <FormActionBar>
            <Button type="submit" isLoading={saving}>
              Create customer
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => router.push(LIST_HREF)}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </section>
  );
}
