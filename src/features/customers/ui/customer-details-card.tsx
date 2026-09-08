"use client";

import { useEffect, useState } from "react";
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
import { CustomerDetail } from "../types/admin-customer.type";
import { CustomerIdentityCard } from "./customer-identity-card";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import {
  CustomerDetailsFormValues,
  customerDetailsSchema,
} from "../schema/customer.schema";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";

type Props = {
  customer: CustomerDetail;
};

/**
 * Who the customer is, and the fields that change it.
 *
 * The fields are on the page rather than behind a slide-over: this is an
 * edit screen, and putting its inputs one click away meant a merchant
 * opened a panel to change a phone number, then lost sight of everything
 * they were changing it against.
 *
 * Save appears only once something has actually changed, so the page
 * reads as a record until it is being edited.
 */
export function CustomerDetailsCard({ customer }: Props) {
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);

  const editCustomerDetails = useUpdateMutation({
    endpoint: `/api/admin/customers/${customer.id}`,
    successMessage: "Customer updated successfully.",
    refetchKey: "admin customers",
  });

  const defaults = {
    firstName: customer.firstName ?? "",
    lastName: customer.lastName ?? "",
    phone: customer.phone ?? "",
    marketingOptIn: !!customer.marketingOptIn,
    isActive: customer.isActive ?? true,
  };

  const form = useForm<CustomerDetailsFormValues>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: defaults,
  });

  // Keep the fields in step when the customer changes, or when a save
  // returns fresh data.
  useEffect(() => {
    form.reset({
      firstName: customer.firstName ?? "",
      lastName: customer.lastName ?? "",
      phone: customer.phone ?? "",
      marketingOptIn: !!customer.marketingOptIn,
      isActive: customer.isActive ?? true,
    });
  }, [
    customer.id,
    customer.firstName,
    customer.lastName,
    customer.phone,
    customer.marketingOptIn,
    customer.isActive,
    form,
  ]);

  const isDirty = form.formState.isDirty;

  const submit = async (values: CustomerDetailsFormValues) => {
    setSaving(true);
    try {
      await editCustomerDetails(values, setServerError, () => {
        setServerError("");
        // The saved values become the new baseline, so the bar goes away
        // rather than staying open over a form with nothing left to save.
        form.reset(values);
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <CustomerIdentityCard customer={customer} />

      <Form {...form}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit(submit)();
          }}
          className="rounded-xl border bg-card"
        >
          <div className="border-b px-5 py-3">
            <h3 className="text-sm font-semibold">Customer details</h3>
          </div>

          <div className="space-y-4 px-5 py-4">
            {serverError ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                {serverError}
              </div>
            ) : null}

            {/* Labels in a column on the left, matching the accounting
                software this screen is modelled on — one edge for the eye
                to travel down rather than a fresh start per field. */}
            <Field label="First name">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormControl>
                      <Input
                        placeholder="Jane"
                        disabled={!canUpdate}
                        {...field}
                      />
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
                      <Input
                        placeholder="Doe"
                        disabled={!canUpdate}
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
                      <Input
                        placeholder="+234..."
                        disabled={!canUpdate}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </Field>

            <Field label="Preferences">
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <FormField
                  control={form.control}
                  name="marketingOptIn"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={!!field.value}
                          disabled={!canUpdate}
                          onCheckedChange={(v) => field.onChange(!!v)}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Marketing opt-in
                      </FormLabel>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={!!field.value}
                          disabled={!canUpdate}
                          onCheckedChange={(v) => field.onChange(!!v)}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Active
                      </FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </Field>
          </div>

          {/* Only once there is something to save — a permanently
              enabled Save on an untouched record invites a pointless
              request. */}
          {canUpdate && isDirty ? (
            <div className="flex items-center gap-3 border-t bg-muted/30 px-5 py-3">
              <Button type="submit" size="sm" isLoading={saving}>
                Save changes
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => form.reset(defaults)}
              >
                Cancel
              </Button>
            </div>
          ) : null}
        </form>
      </Form>
    </div>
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
