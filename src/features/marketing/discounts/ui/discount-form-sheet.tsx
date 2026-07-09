/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormSheet } from "@/shared/ui/form-sheet";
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
import type { DiscountCode } from "../types/discount.type";
import { DiscountSchema, type DiscountValues } from "../schema/discount.schema";

type Mode = "create" | "edit";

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

export function DiscountFormSheet({
  open,
  onClose,
  mode,
  initialValues,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  initialValues?: DiscountCode | null;
  onSubmit: (values: DiscountValues) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<DiscountValues>({
    resolver: zodResolver(DiscountSchema) as any,
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && initialValues) {
      form.reset(
        {
          id: initialValues.id,
          code: initialValues.code,
          description: initialValues.description ?? null,
          type: initialValues.type,
          value:
            initialValues.value != null
              ? Number(initialValues.value)
              : undefined,
          minimumPurchaseAmount:
            initialValues.minimumPurchaseAmount != null
              ? Number(initialValues.minimumPurchaseAmount)
              : undefined,
          maxDiscountAmount:
            initialValues.maxDiscountAmount != null
              ? Number(initialValues.maxDiscountAmount)
              : undefined,
          usageLimitTotal: initialValues.usageLimitTotal ?? undefined,
          usageLimitPerCustomer: initialValues.usageLimitPerCustomer ?? 1,
          eligibility: initialValues.eligibility,
          startsAt: initialValues.startsAt
            ? initialValues.startsAt.slice(0, 10)
            : null,
          endsAt: initialValues.endsAt
            ? initialValues.endsAt.slice(0, 10)
            : null,
          isActive: initialValues.isActive,
        },
        { keepErrors: false }
      );
    } else {
      form.reset(DEFAULTS, { keepErrors: false });
    }
  }, [open, mode, initialValues, form]);

  const type = form.watch("type");

  const handleSubmit = async (values: DiscountValues) => {
    try {
      await onSubmit(values);
      setSubmitError(null);
      form.reset();
      onClose();
    } catch (err: any) {
      setSubmitError(err?.message ?? "Failed to save discount code");
    }
  };

  return (
    <FormSheet
      open={open}
      title={mode === "edit" ? "Edit Discount Code" : "Create Discount Code"}
      submitLabel={mode === "edit" ? "Save Changes" : "Create"}
      onClose={onClose}
      onSubmit={form.handleSubmit(handleSubmit)}
      isSubmitting={isSubmitting}
    >
      <Form {...form}>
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
                    <SelectItem value="free_shipping">
                      Free shipping
                    </SelectItem>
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
                          e.target.value === "" ? undefined : Number(e.target.value)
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
                          e.target.value === "" ? undefined : Number(e.target.value)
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
                        e.target.value === "" ? undefined : Number(e.target.value)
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
                          e.target.value === "" ? undefined : Number(e.target.value)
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
                          e.target.value === "" ? 1 : Number(e.target.value)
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
                      onChange={(e) =>
                        field.onChange(e.target.value || null)
                      }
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
                      onChange={(e) =>
                        field.onChange(e.target.value || null)
                      }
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
      </Form>
    </FormSheet>
  );
}
