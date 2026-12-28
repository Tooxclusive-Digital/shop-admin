/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import type { DiscountCode } from "../types/discount.type";
import { DiscountSchema, type DiscountValues } from "../schema/discount.schema";
import {
  useCreateDiscountCode,
  useUpdateDiscountCode,
} from "../hooks/use-discounts";

const LIST_HREF = "/marketing/discounts";

const DEFAULTS: DiscountValues = {
  code: "",
  description: null,
  type: "percentage",
  value: undefined,
  minimumPurchaseAmount: undefined,
  maxDiscountAmount: undefined,
  usageLimitTotal: undefined,
  usageLimitPerCustomer: 1,
  eligibility: "all",
  startsAt: null,
  endsAt: null,
  isActive: true,
};

/**
 * A discount code's fields, on a page rather than in a slide-over.
 *
 * Twelve fields — the most of any form in the admin — with conditional
 * sections for percentage vs fixed. That is an edit screen, and it
 * deserves a URL that can be linked to, reloaded, and not lost to a stray
 * click on a backdrop.
 *
 * Owns its own submit, which the list used to do. A form that knows how
 * to save itself is one the two pages can share without either of them
 * repeating the payload mapping.
 */
export function DiscountForm({ discount }: { discount?: DiscountCode | null }) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const mode = discount ? "edit" : "create";

  const createDiscount = useCreateDiscountCode(session, axios);
  const updateDiscount = useUpdateDiscountCode(session, axios);

  const saved = useDone();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<DiscountValues>({
    resolver: zodResolver(DiscountSchema) as any,
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    if (!discount) return;

    form.reset(
      {
        id: discount.id,
        code: discount.code,
        description: discount.description ?? null,
        type: discount.type,
        value: discount.value != null ? Number(discount.value) : undefined,
        minimumPurchaseAmount:
          discount.minimumPurchaseAmount != null
            ? Number(discount.minimumPurchaseAmount)
            : undefined,
        maxDiscountAmount:
          discount.maxDiscountAmount != null
            ? Number(discount.maxDiscountAmount)
            : undefined,
        usageLimitTotal: discount.usageLimitTotal ?? undefined,
        usageLimitPerCustomer: discount.usageLimitPerCustomer ?? 1,
        eligibility: discount.eligibility,
        startsAt: discount.startsAt ? discount.startsAt.slice(0, 10) : null,
        endsAt: discount.endsAt ? discount.endsAt.slice(0, 10) : null,
        isActive: discount.isActive,
      },
      { keepErrors: false },
    );
  }, [discount, form]);

  const type = form.watch("type");
  const isSubmitting = createDiscount.isPending || updateDiscount.isPending;

  const handleSubmit = async (values: DiscountValues) => {
    if (!activeStoreId) return;

    const payload = {
      code: values.code,
      description: values.description ?? undefined,
      type: values.type,
      value: values.value,
      minimumPurchaseAmount: values.minimumPurchaseAmount,
      maxDiscountAmount: values.maxDiscountAmount,
      usageLimitTotal: values.usageLimitTotal,
      usageLimitPerCustomer: values.usageLimitPerCustomer,
      eligibility: values.eligibility,
      startsAt: values.startsAt ?? undefined,
      endsAt: values.endsAt ?? undefined,
      isActive: values.isActive,
    };

    try {
      setSubmitError(null);

      if (mode === "create") {
        await createDiscount.mutateAsync({
          ...payload,
          storeId: activeStoreId,
        });
      } else {
        if (!discount?.id) return;
        await updateDiscount.mutateAsync({
          id: discount.id,
          storeId: activeStoreId,
          input: payload,
        });
      }

      saved.leave(() => router.push(LIST_HREF));
    } catch (err: any) {
      // Stays on the filled-in form: losing twelve fields to a duplicate
      // code is worse than the error itself.
      setSubmitError(err?.message ?? "Failed to save discount code");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="max-w-3xl">
        <div className="space-y-4">
          <FormField
            name="code"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Code</FormLabel>
                <FormControl>
                  <Input
                    className="h-14 font-mono uppercase"
                    placeholder="SUMMER25"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="description"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description (optional)</FormLabel>
                <FormControl>
                  <Input
                    className="h-14"
                    placeholder="Summer sale for returning customers"
                    value={field.value ?? ""}
                    onChange={(e) =>
                      field.onChange(e.target.value ? e.target.value : null)
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="type"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Discount type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="h-14">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage off</SelectItem>
                    <SelectItem value="fixed">Fixed amount off</SelectItem>
                    <SelectItem value="free_shipping">Free shipping</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {type !== "free_shipping" && (
            <FormField
              name="value"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>
                    {type === "percentage" ? "Percentage (%)" : "Amount (₦)"}
                  </FormLabel>
                  <FormControl>
                    <Input
                      className="h-14"
                      type="number"
                      inputMode="decimal"
                      placeholder={type === "percentage" ? "15" : "2000"}
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {type === "percentage" && (
            <FormField
              name="maxDiscountAmount"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Maximum discount amount (optional)</FormLabel>
                  <FormControl>
                    <Input
                      className="h-14"
                      type="number"
                      inputMode="decimal"
                      placeholder="No cap"
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            name="minimumPurchaseAmount"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Minimum purchase amount (optional)</FormLabel>
                <FormControl>
                  <Input
                    className="h-14"
                    type="number"
                    inputMode="decimal"
                    placeholder="No minimum"
                    value={Number.isFinite(field.value) ? field.value : ""}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              name="usageLimitTotal"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total uses (optional)</FormLabel>
                  <FormControl>
                    <Input
                      className="h-14"
                      type="number"
                      inputMode="numeric"
                      placeholder="Unlimited"
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="usageLimitPerCustomer"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Uses per customer</FormLabel>
                  <FormControl>
                    <Input
                      className="h-14"
                      type="number"
                      inputMode="numeric"
                      value={Number.isFinite(field.value) ? field.value : 1}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === "" ? 1 : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            name="eligibility"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Who can use this code</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="h-14">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All customers</SelectItem>
                    <SelectItem value="first_time_customer">
                      First-time customers only
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              name="startsAt"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Starts (optional)</FormLabel>
                  <FormControl>
                    <Input
                      className="h-14"
                      type="date"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value || null)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="endsAt"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ends (optional)</FormLabel>
                  <FormControl>
                    <Input
                      className="h-14"
                      type="date"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value || null)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            name="isActive"
            control={form.control}
            render={({ field }) => (
              <FormItem className="flex h-14 items-center justify-between rounded-md border px-4">
                <FormLabel className="mb-0">Active</FormLabel>
                <FormControl>
                  <Switch
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          {submitError && <p className="text-sm text-red-600">{submitError}</p>}
        </div>
        <FormActionBar>
          <Button
            type="submit"
            isLoading={isSubmitting}
            busyLabel={mode === "edit" ? "Saving" : "Creating"}
            doneLabel={mode === "edit" ? "Saved" : "Created"}
            isDone={saved.isDone}
          >
            {mode === "edit" ? "Save changes" : "Create discount"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => router.push(LIST_HREF)}
          >
            Cancel
          </Button>
        </FormActionBar>
      </form>
    </Form>
  );
}
