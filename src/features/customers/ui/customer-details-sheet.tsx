"use client";

import { useEffect, useState } from "react";
import { useForm, type Control, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { FormSheet } from "@/shared/ui/form-sheet";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { CustomerDetail } from "../types/admin-customer.type";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import {
  CustomerDetailsFormValues,
  customerDetailsSchema,
} from "../schema/customer.schema";
import { Field } from "./field-row";
import { useDone } from "@/shared/hooks/use-done";

type Props = {
  customer: CustomerDetail;
  open: boolean;
  onClose: () => void;
};

/**
 * The fields that change who the customer is, in a sheet opened by Edit
 * on the Contact card. The page itself is a summary of the customer, so
 * the form sits beside it rather than at the foot of it.
 */
export function CustomerDetailsSheet({ customer, open, onClose }: Props) {
  const [serverError, setServerError] = useState("");
  const saved = useDone();
  const [saving, setSaving] = useState(false);

  const editCustomerDetails = useUpdateMutation({
    endpoint: `/api/admin/customers/${customer.id}`,
    successMessage: null,
    refetchKey: "admin customers",
  });

  const form = useForm<CustomerDetailsFormValues>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: valuesFrom(customer),
  });

  // Starts from the saved customer each time it opens: a cancelled edit
  // isn't still there the next time.
  useEffect(() => {
    if (!open) return;
    form.reset(valuesFrom(customer));
    setServerError("");
    // valuesFrom reads only these fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    open,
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

  const close = () => {
    if (saving) return;
    saved.clear();
    onClose();
  };

  const submit = async (values: CustomerDetailsFormValues) => {
    setSaving(true);
    try {
      await editCustomerDetails(values, setServerError, () => {
        setServerError("");
        saved.show(onClose);
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSheet
      open={open}
      onClose={close}
      title="Edit customer"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit(submit)();
      }}
      isSubmitting={saving}
      busyLabel="Saving"
      doneLabel="Saved"
      isDone={saved.isDone}
      submitLabel="Save changes"
    >
      <Form {...form}>
        <div className="space-y-4">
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
          />
          <TextRow
            control={form.control}
            name="companyName"
            label="Company"
            placeholder="Registered or trading name"
          />

          <Field label="Contact person">
            <div className="grid gap-2 sm:grid-cols-2">
              <TextInput
                control={form.control}
                name="firstName"
                placeholder="First name"
              />
              <TextInput
                control={form.control}
                name="lastName"
                placeholder="Last name"
              />
            </div>
          </Field>

          <TextRow
            control={form.control}
            name="billingEmail"
            label="Email"
            placeholder="accounts@example.com"
            type="email"
          />
          <TextRow
            control={form.control}
            name="phone"
            label="Phone"
            placeholder="+234..."
          />
          <TextRow
            control={form.control}
            name="taxId"
            label="Tax ID"
            placeholder="TIN or VAT number"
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
      </Form>
    </FormSheet>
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
