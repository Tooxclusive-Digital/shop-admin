"use client";

import { FormEvent, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { FormSheet } from "@/shared/ui/form-sheet";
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

export function CustomerDetailsCard({ customer }: Props) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState("");
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);

  const editCustomerDetails = useUpdateMutation({
    endpoint: `/api/admin/customers/${customer.id}`,
    successMessage: "Customer updated successfully.",
    refetchKey: "admin customers",
  });

  const form = useForm<CustomerDetailsFormValues>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: {
      firstName: customer.firstName ?? "",
      lastName: customer.lastName ?? "",
      phone: customer.phone ?? "",
      marketingOptIn: !!customer.marketingOptIn,
      isActive: customer.isActive ?? true,
    },
  });

  // keep defaults in sync when customer changes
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
  const submit = async (values: CustomerDetailsFormValues) => {
    await editCustomerDetails(values, setServerError, () => setOpen(false));
    setServerError("");
  };

  return (
    <>
      <CustomerIdentityCard
        customer={customer}
        canUpdate={canUpdate}
        onEdit={() => setOpen(true)}
      />

      <FormSheet
        open={open}
        onClose={() => setOpen(false)}
        mode="edit"
        title="Edit customer"
        description="Update customer details"
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          void form.handleSubmit(submit)();
        }}
        submitLabel="Save"
        isSubmitting={false}
      >
        {serverError ? (
          <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm">
            {serverError}
          </div>
        ) : null}

        <Form {...form}>
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input placeholder="Jane" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input placeholder="Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="+44..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center gap-6 pt-2">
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
          </div>
        </Form>
      </FormSheet>
    </>
  );
}
