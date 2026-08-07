"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Form,
} from "@/shared/ui/form";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateQuote } from "@/features/quotes/hooks/use-quotes";
import {
  CreateQuoteFormValues,
  createQuoteSchema,
} from "../schema/quote.schema";
import { toast } from "sonner";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { Label } from "@/shared/ui/label";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function CreateQuoteSheet({ open, onClose }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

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

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const created = await createQuote.mutateAsync({
        ...values,
        storeId: activeStoreId ?? values.storeId,
        meta: {
          isAdmin: true,
        },
        items: [], // Items are added on the next page
      });

      onClose();
      router.push(`/sales/rfqs/${created.id}`);
    } catch (error) {
      onClose();
      toast.error("Failed to create quote. Please try again.", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  });

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      mode="create"
      title="Create quote"
      description="Create a quote draft and add items on the next page."
      onSubmit={onSubmit}
      isSubmitting={createQuote.isPending}
      submitLabel="Create quote"
    >
      <Form {...form}>
        <div className="space-y-4">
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
                      // Picking a customer always syncs name/email to that
                      // customer's real record — switching to a different
                      // customer must update the fields, not leave the
                      // previous pick's values behind. Clearing back to
                      // "No customer" leaves whatever's typed as-is, since
                      // the merchant may still want free-text details.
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
                  Link this quote to an existing customer, or leave blank
                  and just fill in their details below.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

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
        </div>
      </Form>
    </FormSheet>
  );
}
