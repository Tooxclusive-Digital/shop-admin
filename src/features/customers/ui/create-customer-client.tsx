"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/shared/ui/button";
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
import { useCreateCustomer } from "../hooks/use-create-customer";
import type { CreateCustomerPayload } from "../hooks/use-create-customer";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

const LIST_HREF = "/customers";

const schema = z.object({
  email: z.email("Please enter a valid email."),
  firstName: z.string().trim().optional().or(z.literal("")),
  lastName: z.string().trim().optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  marketingOptIn: z.boolean().optional(),
});

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  email: "",
  firstName: "",
  lastName: "",
  phone: "",
  marketingOptIn: false,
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
      email: values.email.trim().toLowerCase(),
      firstName: values.firstName?.trim() || undefined,
      lastName: values.lastName?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      marketingOptIn: !!values.marketingOptIn,
      storeId: activeStoreId,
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
          <Field label="Email">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input
                      autoFocus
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

          <Field label="First name">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input placeholder="Jane" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Field>

          <Field label="Last name">
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormControl>
                    <Input placeholder="Doe" {...field} />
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

          <div className="flex items-center gap-3 border-t pt-4">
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
          </div>
        </form>
      </Form>
    </section>
  );
}

/** A labelled row: label left, control right. */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start sm:gap-4">
      <span className="text-sm font-medium text-muted-foreground sm:pt-2.5">
        {label}
      </span>
      <div className="min-w-0 sm:max-w-md">{children}</div>
    </div>
  );
}
