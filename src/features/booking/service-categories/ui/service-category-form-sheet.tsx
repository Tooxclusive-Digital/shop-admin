"use client";

import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";

import { z } from "zod";
import { ServiceCategoryFormSchema } from "../schema/service-category.schema";
import {
  useCreateServiceCategory,
  useUpdateServiceCategory,
} from "../hooks/use-service-categories";
import type { ServiceCategory } from "../types/service-category.type";

type ServiceCategoryFormInput = z.input<typeof ServiceCategoryFormSchema>;
type ServiceCategoryFormOutput = z.output<typeof ServiceCategoryFormSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  category: ServiceCategory | null; // null = create mode
  storeId: string;
};

export function ServiceCategoryFormSheet({
  open,
  onClose,
  category,
  storeId,
}: Props) {
  const mode = category ? "edit" : "create";
  const createCategory = useCreateServiceCategory();
  const updateCategory = useUpdateServiceCategory(category?.id ?? "");

  const form = useForm<
    ServiceCategoryFormInput,
    unknown,
    ServiceCategoryFormOutput
  >({
    resolver: zodResolver(ServiceCategoryFormSchema),
    values: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      isActive: category?.isActive ?? true,
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const submit = form.handleSubmit(async (values) => {
    if (mode === "create") {
      await createCategory({ storeId, ...values });
    } else {
      await updateCategory(values);
    }
    onClose();
  });

  return (
    <FormSheet
      open={open}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      mode={mode}
      title={mode === "create" ? "New category" : "Edit category"}
      description="Group related services together, e.g. Bridal, Editorial."
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      isSubmitting={isSubmitting}
      submitLabel={mode === "create" ? "Create" : "Save"}
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Bridal"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description (optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={3} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <FormLabel>Active</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    Off hides this category (and its services) from the
                    storefront.
                  </p>
                </div>
                <FormControl>
                  <Switch
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}
