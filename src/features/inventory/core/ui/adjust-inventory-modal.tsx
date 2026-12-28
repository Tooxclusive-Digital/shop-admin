"use client";

import { FormModal } from "@/shared/ui/form-modal";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import {
  ADJUSTMENT_REASON_GROUPS,
  ADJUSTMENT_REASONS,
  adjustmentReason,
  type AdjustmentReason,
} from "../lib/adjustment-reasons";

import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { useDone } from "@/shared/hooks/use-done";

type Props = {
  open: boolean;
  onClose: () => void;

  productVariantId: string;
  locationId: string;

  productName?: string;
  variantTitle?: string | null;
  sku?: string | null;

  // Optional context to show user
  currentOnHand?: number;
};

const schema = z
  .object({
    delta: z
      .transform(Number)
      .pipe(
        z
          .number()
          .int("Use a whole number")
          .refine((n) => n !== 0, "Enter how much to add or remove"),
      ),

    // Required here; optional on the backend only for older app versions.
    reason: z.string().min(1, "Choose a reason"),

    notes: z
      .string()
      .trim()
      .max(255, "Notes cannot exceed 255 characters")
      .optional(),
  })
  .superRefine((v, ctx) => {
    const reason = adjustmentReason(v.reason);
    if (!reason) return;
    // Damage can't add stock and a delivery can't remove it.
    if (reason.direction === "in" && v.delta < 0) {
      ctx.addIssue({
        code: "custom",
        path: ["delta"],
        message: `${reason.label} adds stock: use a plus figure`,
      });
    }
    if (reason.direction === "out" && v.delta > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["delta"],
        message: `${reason.label} removes stock: use a minus figure, e.g. -2`,
      });
    }
    if (reason.value === "other" && !v.notes?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["notes"],
        message: "Say what the change is for",
      });
    }
  });

type Values = z.infer<typeof schema>;

const EMPTY = { delta: 1, reason: "", notes: "" };

export function AdjustInventoryModal({
  open,
  onClose,
  productVariantId,
  locationId,
  productName,
  variantTitle,
  sku,
  currentOnHand,
}: Props) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  const adjust = useUpdateMutation({
    endpoint: `/api/inventory/items/adjust`,
    successMessage: null,
    refetchKey: "inventory", // keep consistent with your cache keys
  });

  const isSubmitting = form.formState.isSubmitting;
  const reason = useWatch({ control: form.control, name: "reason" });

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    const done = await adjust({
      productVariantId,
      locationId,
      delta: values.delta,
      reason: values.reason as AdjustmentReason,
      notes: values.notes?.trim() || undefined,
    });

    if (!done) return;
    saved.show(() => {
      form.reset(EMPTY);
      onClose();
    });
  });

  return (
    <FormModal
      open={open}
      onClose={() => {
        if (!isSubmitting) {
          saved.clear();
          form.reset(EMPTY);
          onClose();
        }
      }}
      mode="edit"
      title="Adjust inventory"
      description={
        productName
          ? `${productName}${variantTitle ? ` • ${variantTitle}` : ""}${
              sku ? ` • ${sku}` : ""
            }`
          : "Manually adjust stock level at this location."
      }
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      isSubmitting={isSubmitting}
      busyLabel="Applying"
      doneLabel="Applied"
      isDone={saved.isDone}
      submitLabel="Apply"
      cancelLabel="Cancel"
    >
      <Form {...form}>
        {typeof currentOnHand === "number" ? (
          <div className="text-sm text-muted-foreground">
            Current on hand:{" "}
            <span className="font-medium">{currentOnHand}</span>
          </div>
        ) : null}

        <FormField
          control={form.control}
          name="delta"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Change</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="number"
                  step={1}
                  placeholder="e.g. 5 or -2"
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
              <div className="text-xs text-muted-foreground">
                Use positive to add stock, negative to reduce.
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <FormControl>
                  <SelectTrigger size="default" className="w-full">
                    <SelectValue placeholder="Choose a reason" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ADJUSTMENT_REASON_GROUPS.map((g) => (
                    <SelectGroup key={g.direction}>
                      <SelectLabel>{g.label}</SelectLabel>
                      {ADJUSTMENT_REASONS.filter(
                        (r) => r.direction === g.direction,
                      ).map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Notes{reason === "other" ? "" : " (optional)"}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder={
                    reason === "other"
                      ? "What's the change for?"
                      : "Anything to add…"
                  }
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
    </FormModal>
  );
}
