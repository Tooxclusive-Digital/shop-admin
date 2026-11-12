"use client";

import { useEffect, useState } from "react";
import { useForm, type Control, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/shared/ui/button";
import { H4 } from "@/shared/ui/typography";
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
import { CustomerFactsCard, CustomerPageTitle } from "./customer-identity-card";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import {
  CustomerDetailsFormValues,
  customerDetailsSchema,
} from "../schema/customer.schema";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import { Field } from "./field-row";

type Props = {
  customer: CustomerDetail;
  /** Beside the details on wide screens, under them otherwise. */
  aside?: React.ReactNode;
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
export function CustomerDetailsCard({ customer, aside }: Props) {
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);

  const editCustomerDetails = useUpdateMutation({
    endpoint: `/api/admin/customers/${customer.id}`,
    successMessage: "Customer updated successfully.",
    refetchKey: "admin customers",
  });

  const defaults = valuesFrom(customer);

  const form = useForm<CustomerDetailsFormValues>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: defaults,
  });

  // Keep the fields in step when the customer changes, or when a save
  // returns fresh data.
  useEffect(() => {
    form.reset(valuesFrom(customer));
    // valuesFrom reads only these fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    customer.id,
    customer.displayName,
    customer.companyName,
    customer.firstName,
    customer.lastName,
    customer.billingEmail,
    customer.phone,
    customer.taxId,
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
    <div>
      <CustomerPageTitle customer={customer} />

      {/* Like the order page: the summary card and the details down the
          left, the side content (addresses) on the right. */}
      <div className="grid gap-x-12 gap-y-10 xl:grid-cols-2">
        <div className="min-w-0 space-y-8">
          <CustomerFactsCard customer={customer} />
          <Form {...form}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void form.handleSubmit(submit)();
              }}
              // The rows' width (10rem label + 1rem gap + 28rem input), so the
              // save bar's rule ends where the fields do.
              className="max-w-[39rem] scroll-mt-20 space-y-4"
              // "Edit customer" in a list's customer menu lands here.
              id="customer-details"
            >
              <H4 className="text-lg">Customer details</H4>
              {serverError ? (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {serverError}
                </div>
              ) : null}

              {/* Labels in a column on the left, matching the accounting
                  software this screen is modelled on — one edge for the eye
                  to travel down rather than a fresh start per field. */}
              <TextRow
                control={form.control}
                name="displayName"
                label="Display name"
                placeholder="The Wheatbaker Hotel"
                hint="Printed on invoices and quotes."
                disabled={!canUpdate}
              />
              <TextRow
                control={form.control}
                name="companyName"
                label="Company"
                placeholder="Registered or trading name"
                disabled={!canUpdate}
              />

              <Field label="Contact person">
                <div className="grid gap-2 sm:grid-cols-2">
                  <TextInput
                    control={form.control}
                    name="firstName"
                    placeholder="First name"
                    disabled={!canUpdate}
                  />
                  <TextInput
                    control={form.control}
                    name="lastName"
                    placeholder="Last name"
                    disabled={!canUpdate}
                  />
                </div>
              </Field>

              <TextRow
                control={form.control}
                name="billingEmail"
                label="Email"
                placeholder="accounts@example.com"
                type="email"
                disabled={!canUpdate}
              />
              <TextRow
                control={form.control}
                name="phone"
                label="Phone"
                placeholder="+234..."
                disabled={!canUpdate}
              />
              <TextRow
                control={form.control}
                name="taxId"
                label="Tax ID"
                placeholder="TIN or VAT number"
                disabled={!canUpdate}
              />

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

              {/* Only once there is something to save — a permanently
                  enabled Save on an untouched record invites a pointless
                  request. */}
              {canUpdate && isDirty ? (
                <div className="flex items-center gap-3 border-t pt-4">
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
        {aside ? <div className="min-w-0">{aside}</div> : null}
      </div>
    </div>
  );
}

type TextFieldName = Exclude<
  Path<CustomerDetailsFormValues>,
  "marketingOptIn" | "isActive"
>;

/** One text input bound to the form, with its message under it. */
function TextInput({
  control,
  name,
  placeholder,
  type,
  disabled,
}: {
  control: Control<CustomerDetailsFormValues>;
  name: TextFieldName;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="space-y-1">
          <FormControl>
            <Input
              type={type}
              placeholder={placeholder}
              disabled={disabled}
              {...field}
              value={(field.value as string | undefined) ?? ""}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** A labelled text row, with an optional hint under the input. */
function TextRow({
  label,
  hint,
  ...input
}: React.ComponentProps<typeof TextInput> & { label: string; hint?: string }) {
  return (
    <Field label={label}>
      <TextInput {...input} />
      {hint ? (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </Field>
  );
}

/** The form's values for a customer. */
function valuesFrom(customer: CustomerDetail): CustomerDetailsFormValues {
  return {
    displayName: customer.displayName ?? "",
    companyName: customer.companyName ?? "",
    firstName: customer.firstName ?? "",
    lastName: customer.lastName ?? "",
    billingEmail: customer.billingEmail ?? "",
    phone: customer.phone ?? "",
    taxId: customer.taxId ?? "",
    marketingOptIn: !!customer.marketingOptIn,
    isActive: customer.isActive ?? true,
  };
}
