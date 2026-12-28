/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { Percent } from "lucide-react";
import { toast } from "sonner";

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
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import FormError from "@/shared/ui/form-error";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBillingPermissions } from "@/features/finance/hooks/use-billing-permissions";

import type { Tax } from "../types/tax.type";
import {
  TaxSchema,
  type TaxValues,
  bpsToPercent,
  percentToBps,
} from "../schema/tax.schema";
import { useCreateTax, useGetTaxes, useUpdateTax } from "../hooks/use-taxes";

const LIST_HREF = "/settings/tax-settings";

const EMPTY: TaxValues = {
  name: "",
  code: null,
  ratePercent: 0,
  isInclusive: false,
  isDefault: false,
  isActive: true,

  // Matches the column defaults: a new tax applies at the till straight
  // away, and reaches customers only once the merchant says so.
  applyToWebsite: false,
  applyToPos: true,
};

export function TaxFormClient({ taxId }: { taxId?: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreateTax, canUpdateTax } = useBillingPermissions(permissions);

  const isEdit = !!taxId;

  // The list endpoint is reused rather than adding a get-one: taxes are a
  // handful of rows per store and the list is already cached by the page
  // the merchant arrived from, so this usually resolves without a request.
  const { data: taxes = [], isLoading } = useGetTaxes(
    { storeId: activeStoreId },
    session,
    axios,
  );

  const existing = useMemo(
    () => (isEdit ? taxes.find((t: Tax) => t.id === taxId) : undefined),
    [taxes, taxId, isEdit],
  );

  const createTax = useCreateTax(session, axios);
  const updateTax = useUpdateTax(session, axios);
  const saved = useDone();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<TaxValues>({
    resolver: zodResolver(TaxSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!isEdit || !existing) return;
    form.reset(
      {
        id: existing.id,
        name: existing.name ?? "",
        code: existing.code ?? null,
        ratePercent: bpsToPercent(existing.rateBps),
        isInclusive: !!existing.isInclusive,
        isDefault: !!existing.isDefault,
        isActive: existing.isActive ?? true,
        // ?? rather than !!: the columns are nullable, and null means
        // "not decided" — off for the website, on for the till, matching
        // the backend defaults.
        applyToWebsite: existing.applyToWebsite ?? false,
        applyToPos: existing.applyToPos ?? true,
      },
      { keepErrors: false },
    );
  }, [existing, isEdit, form]);

  const canSubmit = isEdit ? canUpdateTax : canCreateTax;
  const isSubmitting = createTax.isPending || updateTax.isPending;

  const onSubmit = async (values: TaxValues) => {
    const payload = {
      name: values.name,
      code: values.code ?? null,
      rateBps: percentToBps(values.ratePercent),
      isInclusive: !!values.isInclusive,
      isDefault: !!values.isDefault,
      isActive: values.isActive ?? true,
      applyToWebsite: !!values.applyToWebsite,
      applyToPos: !!values.applyToPos,
      storeId: activeStoreId,
    };

    try {
      setSubmitError(null);
      if (isEdit && taxId) {
        await updateTax.mutateAsync({ taxId, input: payload });
      } else {
        await createTax.mutateAsync(payload);
      }
      saved.leave(() => router.push(LIST_HREF));
    } catch (err: any) {
      // The backend's message, not err.message: the axios interceptor
      // rejects the raw error, so err.message is only "Request failed
      // with status code 400" — which tells a merchant nothing. The real
      // text (e.g. "Another active tax already applies to website
      // checkout for this store") lives on the response body.
      const message =
        err?.response?.data?.error?.message ?? "Failed to save tax";
      setSubmitError(message);
      toast.error(message);
    }
  };

  if (isEdit && isLoading) return <Loading />;

  // Edit of a tax that isn't in the list — a stale link, or a row that was
  // deactivated in another tab. Say so rather than rendering a blank form
  // that would silently create a second tax on submit.
  if (isEdit && !isLoading && !existing) {
    return (
      <EmptyState
        icon={<Percent />}
        title="Tax not found"
        description="This tax no longer exists, or it belongs to a different store."
        primaryAction={{ label: "Back to taxes", href: LIST_HREF }}
      />
    );
  }

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href={LIST_HREF} label="Back to taxes" />
      <PageHeader title={isEdit ? "Edit tax" : "Add tax"} />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 space-y-9 pb-6"
          noValidate
        >
          <SettingsGroup
            title="The tax"
            description="The name customers see beside the amount."
          >
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Tax name</FormLabel>
                  <FormControl>
                    <Input placeholder="VAT" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="ratePercent"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Rate (%)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder="7.5"
                      value={Number.isFinite(field.value) ? field.value : 0}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === "" ? 0 : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="code"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code (optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="VAT_NG"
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
          </SettingsGroup>

          {/* Grouped and labelled: these are one decision — where this tax
              applies — rather than unrelated toggles, and a merchant can
              have a second tax with different answers. */}
          <SettingsGroup
            title="Where it applies"
            description="On invoices and quotes you pick a tax for each line instead."
          >
            <SwitchRows>
              <FormField
                name="applyToWebsite"
                control={form.control}
                render={({ field }) => (
                  <SwitchRow
                    label="Website checkout"
                    description="Orders your customers place on your website."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <FormField
                name="applyToPos"
                control={form.control}
                render={({ field }) => (
                  <SwitchRow
                    label="Point of Sale"
                    description="Sales rung up at the till."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </SwitchRows>
          </SettingsGroup>

          <SettingsGroup
            title="How it works"
            description="Whether it's added on top, and when it's used."
          >
            <SwitchRows>
              <FormField
                name="isInclusive"
                control={form.control}
                render={({ field }) => (
                  <SwitchRow
                    label="Prices already include it"
                    description="Off, the tax is added at checkout."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <FormField
                name="isDefault"
                control={form.control}
                render={({ field }) => (
                  <SwitchRow
                    label="Default tax"
                    description="Used wherever you haven't chosen a tax."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <FormField
                name="isActive"
                control={form.control}
                render={({ field }) => (
                  <SwitchRow
                    label="Active"
                    description="Off, it isn't charged on new orders."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </SwitchRows>
          </SettingsGroup>

          <FormError message={submitError ?? undefined} />

          <FormActionBar>
            <Button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              isLoading={isSubmitting}
              busyLabel={isEdit ? "Saving" : "Creating"}
              doneLabel={isEdit ? "Saved" : "Created"}
              isDone={saved.isDone}
            >
              {isEdit ? "Save changes" : "Create tax"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(LIST_HREF)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}
