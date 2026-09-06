"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import type { Tax } from "../types/tax.type";
import { taxColumns } from "./tax-columns";
import { TaxFormModal } from "./tax-form-modal";
import type { TaxValues } from "../schema/tax.schema";
import { percentToBps } from "../schema/tax.schema";
import {
  useCreateTax,
  useGetTaxes,
  useSetDefaultTax,
  useUpdateTax,
} from "../hooks/use-taxes";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { TaxMobileRow } from "./tax-mobile-row";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBillingPermissions } from "@/features/billing/hooks/use-billing-permissions";
import { ChargeTaxToggle } from "./charge-tax-toggle";

type Tab = "active" | "inactive" | "all";

const TAB_CHIPS: { value: Tab; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "all", label: "All" },
];

function MobileTabChips({
  value,
  onChange,
}: {
  value: Tab;
  onChange: (v: Tab) => void;
}) {
  return (
    <div className="sm:hidden">
      <div className="flex flex-wrap gap-2">
        {TAB_CHIPS.map((t) => {
          const active = value === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => onChange(t.value)}
              className="active:scale-[0.98]"
            >
              <Badge
                variant="secondary"
                className={cn(
                  "rounded-full px-3 py-1 text-xs cursor-pointer select-none",
                  "bg-transparent border",
                  active
                    ? "font-semibold text-primary border-primary/40"
                    : "text-muted-foreground",
                )}
              >
                {t.label}
              </Badge>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TaxClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreateTax, canUpdateTax, canDeleteTax } =
    useBillingPermissions(permissions);

  const [tab, setTab] = useState<Tab>("all");

  const activeParam =
    tab === "all" ? undefined : tab === "active" ? true : false;

  const { data: taxes = [], isLoading } = useGetTaxes(
    { active: activeParam, storeId: activeStoreId },
    session,
    axios,
  );

  // Fetched unfiltered rather than read off `taxes` above: that list is
  // narrowed by the active tab, so the toggle would appear to lose its
  // default rate simply because the merchant switched to "Inactive".
  // An inactive default is no use to checkout either, hence both checks.
  const { data: allTaxes = [] } = useGetTaxes(
    { storeId: activeStoreId },
    session,
    axios,
  );
  const hasDefaultTax = useMemo(
    () => allTaxes.some((t: Tax) => t.isDefault && t.isActive !== false),
    [allTaxes],
  );

  const createTax = useCreateTax(session, axios);
  const updateTax = useUpdateTax(session, axios);
  const setDefault = useSetDefaultTax(session, axios);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<Tax | null>(null);

  const cols = useMemo(
    () =>
      taxColumns({
        onEdit: (row) => {
          setSelected(row);
          setMode("edit");
          setOpen(true);
        },
        onSetDefault: async (row) => {
          await setDefault.mutateAsync(row.id);
        },
        canEdit: canUpdateTax,
        canDelete: canDeleteTax,
      }),
    [setDefault, canUpdateTax, canDeleteTax],
  );

  const onSubmit = async (values: TaxValues) => {
    const payload = {
      name: values.name,
      code: values.code ?? null,
      rateBps: percentToBps(values.ratePercent),
      isInclusive: !!values.isInclusive,
      isDefault: !!values.isDefault,
      isActive: values.isActive ?? true,
      storeId: activeStoreId,
    };

    if (mode === "create") {
      await createTax.mutateAsync(payload);
      return;
    }

    if (!selected?.id) return;

    await updateTax.mutateAsync({
      taxId: selected.id,
      input: payload,
    });
  };

  if (isLoading) return <Loading />;

  if (tab === "all" && taxes.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Tax Settings"
          description="Manage your tax settings"
          tooltip="Configure tax rates for invoices, quotes and the till. Storefront orders are taxed only when 'Charge tax online' is on."
        />
        <EmptyState
          illustration={{ src: "/illustrations/clumsy.svg", alt: "" }}
          title="No tax rates yet"
          description="Add a tax rate and it'll be applied automatically to invoices and checkout — mark one as default to have it apply everywhere by default."
          primaryAction={
            canCreateTax
              ? {
                  label: "Add tax",
                  onClick: () => {
                    setMode("create");
                    setSelected(null);
                    setOpen(true);
                  },
                }
              : undefined
          }
        />
        <TaxFormModal
          open={open}
          onClose={() => setOpen(false)}
          mode={mode}
          initialValues={selected}
          onSubmit={onSubmit}
          isSubmitting={createTax.isPending || updateTax.isPending}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tax Settings"
        description="Manage your tax settings"
        tooltip="Configure tax rates for invoices, quotes and the till. Storefront orders are taxed only when 'Charge tax online' is on."
      >
        <div className="flex flex-wrap items-center gap-4">
          <ChargeTaxToggle
            hasDefaultTax={hasDefaultTax}
            canManage={canUpdateTax}
          />
          {canCreateTax && (
            <Button
              onClick={() => {
                setMode("create");
                setSelected(null);
                setOpen(true);
              }}
            >
              Add tax
            </Button>
          )}
        </div>
      </PageHeader>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        {/* Mobile chips */}
        <MobileTabChips value={tab} onChange={setTab} />

        {/* Desktop tabs */}
        <TabsList className="hidden sm:inline-flex">
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="inactive">Inactive</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-4">
        <DataTable
          columns={cols}
          data={taxes}
          mobileRow={TaxMobileRow}
          emptyState={{
            title:
              tab === "active"
                ? "No active tax rates"
                : "No inactive tax rates",
            description: "Switch tabs or add a new tax rate.",
          }}
          tableMeta={{
            onEdit: (row: Tax) => {
              setSelected(row);
              setMode("edit");
              setOpen(true);
            },
            onSetDefault: async (row: Tax) => {
              await setDefault.mutateAsync(row.id);
            },
            refetchKey: ["billing", "taxes", "list", "all"],
            canEdit: canUpdateTax,
            canDelete: canDeleteTax,
          }}
        />
      </div>

      <TaxFormModal
        open={open}
        onClose={() => setOpen(false)}
        mode={mode}
        initialValues={selected}
        onSubmit={onSubmit}
        isSubmitting={createTax.isPending || updateTax.isPending}
      />
    </div>
  );
}
