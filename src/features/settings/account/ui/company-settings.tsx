"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";

import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
} from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";
import Loading from "@/shared/ui/loading";
import {
  OptionField,
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
} from "@/shared/ui/settings-group";

import { CompanyAccount } from "../types/company-account.type";
import { useCompanyAccount } from "../hooks/use-company-settings";
import {
  CompanyAccountSchema,
  CompanyAccountValues,
} from "../schema/company.schema";
import {
  currencyOptions,
  defaultLocaleOptions,
  timezoneOptions,
} from "../config/general-settings.config";

function mapCompanyToForm(company: CompanyAccount): CompanyAccountValues {
  return {
    name: company.name,
    slug: company.slug,
    legalName: company.legalName ?? "",
    country: company.country ?? "",
    vatNumber: company.vatNumber ?? "",
    defaultCurrency: company.defaultCurrency ?? "",
    timezone: company.timezone ?? "",
    defaultLocale: company.defaultLocale ?? "",
    billingEmail: company.billingEmail ?? "",
    plan: company.plan,
  };
}

export default function CompanyAccountSection() {
  const { company, isLoading, fetchError, updateCompany } = useCompanyAccount();

  const saved = useDone();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<CompanyAccountValues>({
    resolver: zodResolver(CompanyAccountSchema),
    defaultValues: {
      name: "",
      slug: "",
      legalName: "",
      country: "",
      vatNumber: "",
      defaultCurrency: "",
      timezone: "",
      defaultLocale: "",
      billingEmail: "",
      plan: "",
    },
    mode: "onChange",
  });

  // Populate form when company loads
  useEffect(() => {
    if (company) {
      form.reset(mapCompanyToForm(company));
    }
  }, [company, form]);

  async function onSubmit(values: CompanyAccountValues) {
    setSubmitError(null);

    await updateCompany(
      {
        slug: values.slug,
        legalName: values.legalName || null,
        vatNumber: values.vatNumber || null,
        defaultCurrency: values.defaultCurrency,
        timezone: values.timezone,
        defaultLocale: values.defaultLocale,
        billingEmail: values.billingEmail || null,
        plan: values.plan,
      },
      setSubmitError,
      () => saved.show(),
    );
  }

  if (isLoading && !company) {
    return <Loading />;
  }

  if (fetchError && !company) {
    return (
      <p className="text-sm text-destructive">
        Failed to load company: {fetchError}
      </p>
    );
  }

  return (
    <section className={SETTINGS_WIDTH}>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-9 pb-6">
          <SettingsGroup
            title="Your business"
            description="Who you are on invoices and tax forms."
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Business name</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} disabled />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Short name</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} />
                  </FormControl>
                  <SettingsHint>
                    Used in links. No other business can have it.
                  </SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="legalName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Registered name</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} value={field.value ?? ""} />
                  </FormControl>
                  <SettingsHint>Used on invoices and tax forms</SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      {...field}
                      value={field.value ?? ""}
                      disabled
                      className="capitalize"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="vatNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tax or VAT number</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} value={field.value ?? ""} />
                  </FormControl>
                  <SettingsHint>VAT or TIN, if you have one</SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Currency and region"
            description="How money, dates and times are written."
          >
            <FormField
              control={form.control}
              name="defaultCurrency"
              render={({ field }) => (
                <OptionField
                  label="Currency"
                  field={field}
                  options={currencyOptions}
                />
              )}
            />

            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <OptionField
                  label="Time zone"
                  field={field}
                  options={timezoneOptions}
                />
              )}
            />

            <FormField
              control={form.control}
              name="defaultLocale"
              render={({ field }) => (
                <OptionField
                  label="Language"
                  field={field}
                  options={defaultLocaleOptions}
                />
              )}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Billing"
            description="Your SalesCenta plan and where its receipts go."
          >
            <FormField
              control={form.control}
              name="billingEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <SettingsHint>
                    Where your invoices and receipts are sent
                  </SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="plan"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Plan</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} disabled />
                  </FormControl>
                  <SettingsHint>Change it in Plan &amp; billing</SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />

            {company?.trialEndsAt && (
              <p className="text-[13px] text-muted-foreground">
                Trial ends {format(new Date(company.trialEndsAt), "d MMM yyyy")}
              </p>
            )}
          </SettingsGroup>

          {(submitError || fetchError) && (
            <FormError message={submitError ?? String(fetchError)} />
          )}

          <FormActionBar>
            <Button
              type="submit"
              isLoading={form.formState.isSubmitting}
              busyLabel="Saving"
              doneLabel="Saved"
              isDone={saved.isDone}
            >
              Save changes
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </section>
  );
}
