"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  SetupStoreSchema,
  SetupStoreFormValues,
} from "../schema/setup-store.schema";
import { normalizeHost } from "../lib/domain";
import { useCreateStoreWithDomains } from "../hooks/use-setup";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { slugify } from "@/shared/utils/slugify";
import { currencyOptions } from "@/features/settings/account/config/general-settings.config";

type Props = {
  onSuccess: (storeId: string) => void;
};

const BASE_DOMAIN = "salescenta.com";

export function SetupStep1Store({ onSuccess }: Props) {
  const createStore = useCreateStoreWithDomains();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<SetupStoreFormValues>({
    resolver: zodResolver(SetupStoreSchema),
    defaultValues: {
      name: "",
      slug: "",
      defaultCurrency: "NGN",
      defaultLocale: "en-NG",
      isActive: true,
      domains: [{ domain: "", isPrimary: true }],
      supportedCurrencies: [],
    },
    mode: "onSubmit",
  });

  const isSubmitting = form.formState.isSubmitting;
  const watchedName = useWatch({ control: form.control, name: "name" });

  useEffect(() => {
    const next = slugify(watchedName || "");
    form.setValue("slug", next, { shouldDirty: true, shouldValidate: true });
  }, [watchedName, form]);

  const onSubmit = async (values: SetupStoreFormValues) => {
    setSubmitError(null);

    const domains = (values.domains || [])
      .map((d) => ({ domain: normalizeHost(d.domain), isPrimary: !!d.isPrimary }))
      .filter((d) => !!d.domain);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res: any = await createStore(
        { ...values, slug: values.slug?.trim() || slugify(values.name), domains },
        () => setSubmitError(null),
      );
      const storeId = res?.store?.id ?? res?.data?.store?.id;
      if (storeId) onSuccess(storeId);
    } catch (e: unknown) {
      setSubmitError((e as Error)?.message ?? "Failed to create store");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-8">
        {/* Store name */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Store name</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Serene Store"
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Subdomain */}
        <FormField
          control={form.control}
          name={"domains.0.domain" as never}
          render={({ field }) => {
            const full = String(field.value ?? "");
            const suffix = `.${BASE_DOMAIN}`;
            const subdomain = full.endsWith(suffix)
              ? full.slice(0, -suffix.length)
              : full;

            const setFullHost = (raw: string) => {
              const sub = raw
                .toLowerCase()
                .trim()
                .replace(/\s+/g, "-")
                .replace(/[^a-z0-9-]/g, "")
                .replace(/-+/g, "-")
                .replace(/^-+/, "")
                .replace(/-+$/, "");
              field.onChange(sub ? `${sub}.${BASE_DOMAIN}` : "");
              form.setValue("domains.0.isPrimary" as never, true as never);
            };

            return (
              <FormItem>
                <FormLabel>Your store URL</FormLabel>
                <FormControl>
                  <div className="flex items-stretch rounded-lg border overflow-hidden">
                    <Input
                      value={subdomain}
                      placeholder="yourstore"
                      className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      onChange={(e) => setFullHost(e.target.value)}
                      onBlur={() => {
                        field.onBlur();
                        const normalized = normalizeHost(
                          String(form.getValues("domains.0.domain" as never) ?? ""),
                        );
                        form.setValue("domains.0.domain" as never, normalized as never, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                      }}
                    />
                    <div className="flex items-center px-3 text-sm bg-muted text-muted-foreground border-l font-medium shrink-0">
                      .{BASE_DOMAIN}
                    </div>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        {/* Currency */}
        <FormField
          control={form.control}
          name="defaultCurrency"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Currency</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value ?? "NGN"}
              >
                <FormControl>
                  <SelectTrigger size="default">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {currencyOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {submitError && (
          <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {submitError}
          </div>
        )}

        <Button type="submit" size="default" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Setting up..." : "Get started"}
        </Button>
      </form>
    </Form>
  );
}
