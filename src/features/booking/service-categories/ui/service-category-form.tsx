"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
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
  category: ServiceCategory | null; // null = create mode
  storeId: string;
};

const LIST_HREF = "/bookings/services?tab=categories";

/** Submitted from the page header, the way the service form is. */
export const SERVICE_CATEGORY_FORM_ID = "service-category-form";

/**
 * A category's fields, on a page rather than in a slide-over.
 *
 * Only four fields, so it is the weakest case of the set — but it sits in
 * a section where services, staff and add-ons are all pages now, and one
 * tab behaving differently from its neighbours is its own kind of wrong.
 */
export function ServiceCategoryForm({
  category,
  storeId,
  onSubmittingChange,
}: Props & { onSubmittingChange?: (isSubmitting: boolean) => void }) {
  const router = useRouter();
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

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    const done = await (mode === "create"
      ? createCategory({ storeId, ...values })
      : updateCategory(values));
    if (done) saved.leave(() => router.push(LIST_HREF));
  });

  return (
    <Form {...form}>
      <form
        id={SERVICE_CATEGORY_FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="max-w-3xl"
      >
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
      </form>

      {/* Pinned rather than at the end of the scroll: a merchant who
          changes the first field should not travel to the bottom to
          commit it. */}
      <FormActionBar>
        <Button
          type="submit"
          form={SERVICE_CATEGORY_FORM_ID}
          isLoading={isSubmitting}
          busyLabel={mode === "create" ? "Creating" : "Saving"}
          doneLabel={mode === "create" ? "Created" : "Saved"}
          isDone={saved.isDone}
        >
          {mode === "create" ? "Create category" : "Save changes"}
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
    </Form>
  );
}
