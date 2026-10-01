/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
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
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBillingPermissions } from "@/features/billing/hooks/use-billing-permissions";

import type { Tax } from "../types/tax.type";
import {
  TaxSchema,
  type TaxValues,
  bpsToPercent,
  percentToBps,
} from "../schema/tax.schema";
import { useCreateTax, useGetTaxes, useUpdateTax } from "../hooks/use-taxes";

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

/** A labelled switch row — the same shape the modal used, kept so the
 *  page reads as the same form a merchant already knows. */
function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <FormItem className="flex items-center justify-between gap-4 rounded-md border px-4 py-3">
      <div className="space-y-0.5">
        <FormLabel className="mb-0">{label}</FormLabel>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <FormControl>
        <Switch checked={checked} onCheckedChange={onChange} />
      </FormControl>
    </FormItem>
  );
}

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
        toast.success("Tax updated");
      } else {
        await createTax.mutateAsync(payload);
        toast.success("Tax created");
      }
      router.push("/settings/tax-settings");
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
      <div className="space-y-4">
        <PageHeader
          title="Tax not found"
          description=""
          tooltip="This tax rate may have been deleted, or the link is out of date. Your current rates are listed under Tax settings."
        />
        <p className="text-sm text-muted-foreground">
          This tax no longer exists, or it belongs to a different store.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/settings/tax-settings")}
        >
          Back to Tax Settings
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={isEdit ? "Edit tax" : "Add tax"}
        description={
          isEdit
            ? "Update this tax rate and where it applies."
            : "Create a tax rate for invoices, quotes and checkout."
        }
        tooltip="Inclusive means the rate is already inside your prices; otherwise it's added on top. Turn on website or POS checkout to charge it there. On invoices and quotes you pick a tax per line instead."
      />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="max-w-2xl space-y-4"
          noValidate
        >
          <FormField
            name="name"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tax name</FormLabel>
                <FormControl>
                  <Input className="h-14" placeholder="VAT" {...field} />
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
                    className="h-14"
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

          <FormField
            name="ratePercent"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tax percentage</FormLabel>
                <FormControl>
                  <Input
                    className="h-14"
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

          {/* Grouped and labelled: these three are one decision — where
              this tax applies — rather than three unrelated toggles, and
              a merchant can have a second tax with different answers. */}
          <div className="space-y-3 pt-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold">Where this tax applies</h3>
              <p className="text-xs text-muted-foreground">
                A tax can apply to some channels and not others. Invoices and
                quotes aren&apos;t listed — you pick a tax per line there.
              </p>
            </div>

            <FormField
              name="applyToWebsite"
              control={form.control}
              render={({ field }) => (
                <SwitchRow
                  label="Website checkout"
                  description="Orders your customers place on your storefront."
                  checked={!!field.value}
                  onChange={field.onChange}
                />
              )}
            />

            <FormField
              name="applyToPos"
              control={form.control}
              render={({ field }) => (
                <SwitchRow
                  label="POS checkout"
                  description="Sales rung up at the till."
                  checked={!!field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>

          <FormField
            name="isInclusive"
            control={form.control}
            render={({ field }) => (
              <SwitchRow
                label="Inclusive tax"
                description="Prices already include this tax, rather than it being added at checkout."
                checked={!!field.value}
                onChange={field.onChange}
              />
            )}
          />

          <FormField
            name="isDefault"
            control={form.control}
            render={({ field }) => (
              <SwitchRow
                label="Default tax"
                description="Applied automatically where a tax isn't chosen explicitly."
                checked={!!field.value}
                onChange={field.onChange}
              />
            )}
          />

          <FormField
            name="isActive"
            control={form.control}
            render={({ field }) => (
              <SwitchRow
                label="Active"
                checked={!!field.value}
                onChange={field.onChange}
              />
            )}
          />

          {submitError && <p className="text-sm text-red-600">{submitError}</p>}

          <FormActionBar>
            <Button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              isLoading={isSubmitting}
            >
              {isEdit ? "Save changes" : "Create tax"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/settings/tax-settings")}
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
