/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { isValidPhoneNumber } from "libphonenumber-js";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

import { Switch } from "@/shared/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { TabLabel } from "@/shared/ui/tab-label";
import { InternationalPaymentsCard } from "./international-payments-card";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { offeredCurrencies } from "@/features/settings/stores/core/config/display-currencies";
import { PaystackCard } from "./paystack-card";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/shared/ui/dialog";

import { FiSettings } from "react-icons/fi";
import { CreditCard } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";

import { PAYMENT_METHODS } from "../config/payment-methods.config";
import { StorePaymentMethodRow } from "../types/payment-methods.type";
import {
  useGetStorePaymentMethods,
  useToggleStorePaymentMethod,
  useUpsertBankTransferConfig,
  useUpsertGatewayConfig,
  useUpsertWhatsAppConfig,
} from "../hooks/use-store-payment-methods";
import Image from "next/image";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { usePaymentMethodPermissions } from "../hooks/use-payment-method-permissions";
import { cn } from "@/lib/utils";
// -----------------------------
// helpers
// -----------------------------
function keyOfRow(row: StorePaymentMethodRow) {
  if (row.method === "gateway") return `gateway:${row.provider ?? "unknown"}`;
  return row.method;
}

function normalizeRows(input: unknown): StorePaymentMethodRow[] {
  if (Array.isArray(input)) return input as StorePaymentMethodRow[];

  if (input && typeof input === "object") {
    const maybe = input as any;

    if (Array.isArray(maybe.data)) return maybe.data as StorePaymentMethodRow[];
    if (Array.isArray(maybe.rows)) return maybe.rows as StorePaymentMethodRow[];
    if (Array.isArray(maybe.items))
      return maybe.items as StorePaymentMethodRow[];
    if (Array.isArray(maybe.methods))
      return maybe.methods as StorePaymentMethodRow[];
  }

  return [];
}

function rowsToMap(input: unknown) {
  const rows = normalizeRows(input);
  const map: Record<string, StorePaymentMethodRow | null> = {};

  for (const r of rows) {
    if (!r) continue;
    map[keyOfRow(r)] = r;
  }

  return map;
}

function PaymentMethodIcon({
  icon,
  alt,
}: {
  icon: React.ReactNode | string;
  alt: string;
}) {
  // A logo image or a react-icons glyph; FeatureCardHeader's tile sizes
  // either to the same footprint.
  if (typeof icon === "string") {
    return <Image src={icon} alt={alt} width={24} height={24} />;
  }
  return <>{icon}</>;
}

// -----------------------------
// card component
// -----------------------------
function PaymentMethodCard(props: {
  cfg: any;
  rowByKey: Record<string, StorePaymentMethodRow | null>;
  enabledByKey: Record<string, boolean>;
  formByKey: Record<string, Record<string, any>>;
  openByKey: Record<string, boolean>;
  setOpenByKey: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setField: (key: string, field: string, value: any) => void;
  toggleEnabled: (key: string, next: boolean) => void;
  save: (key: string) => void;
  togglePending: boolean;
  savePending: boolean;
  saveDone: boolean;
  canWrite: boolean;
  /** Rendered inside the card, below the actions row — used by Paystack to
   * point at the payout account without opening a form here. */
  footer?: React.ReactNode;
  /** Blocks turning the method on, with a reason. Used where readiness lives
   * outside the payment_methods row — Paystack can't take a card until a
   * payout account exists, and letting a merchant switch it on regardless
   * just means silence at checkout. */
  enableBlockedReason?: string | null;
}) {
  const {
    cfg,
    rowByKey,
    enabledByKey,
    formByKey,
    openByKey,
    setOpenByKey,
    setField,
    toggleEnabled,
    save,
    togglePending,
    savePending,
    saveDone,
    canWrite,
    footer,
    enableBlockedReason,
  } = props;

  const key = cfg.key;
  const row = rowByKey[key] ?? null;
  const enabledCard = !!enabledByKey[key];
  const values = formByKey[key] ?? {};
  const status = (row?.status ?? "not connected").toLowerCase();

  // No working backend integration — the card is shown for roadmap
  // visibility but can't be configured or switched on, so nobody saves
  // real API keys against a gateway that would fail silently at checkout.
  const comingSoon = !!cfg.comingSoon;

  const hasSettings =
    !comingSoon && Array.isArray(cfg.fields) && cfg.fields.length > 0;

  const isConnected = status === "connected";
  const statusLabel = isConnected ? "Connected" : "Not connected";

  return (
    <FeatureCard className={cn(comingSoon && "opacity-70")}>
      <FeatureCardHeader
        icon={<PaymentMethodIcon icon={cfg.icon} alt={cfg.title} />}
        action={
          <Switch
            aria-label={`Turn ${cfg.title} ${enabledCard ? "off" : "on"}`}
            checked={comingSoon ? false : enabledCard}
            onCheckedChange={(v) => toggleEnabled(key, v)}
            disabled={
              comingSoon ||
              togglePending ||
              !canWrite ||
              (!enabledCard && !!enableBlockedReason) ||
              (!enabledCard && cfg.requiresValidSavedConfig
                ? !cfg.requiresValidSavedConfig(row)
                : false)
            }
          />
        }
      />
      <FeatureCardTitle>{cfg.title}</FeatureCardTitle>
      <FeatureCardDescription>{cfg.description}</FeatureCardDescription>

      {/* Settings on the left, status on the right. */}
      <FeatureCardFooter>
        {hasSettings && canWrite ? (
          <Dialog
            open={!!openByKey[key]}
            onOpenChange={(open) =>
              setOpenByKey((p) => ({ ...p, [key]: open }))
            }
          >
            <DialogTrigger asChild>
              <Button type="button" variant="outline">
                <FiSettings />
                Settings
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{cfg.title} settings</DialogTitle>
                <DialogDescription>
                  {cfg.settingsDescription ??
                    "What this payment method needs to work."}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {cfg.fields.map((f: any) => {
                  const v = String(values[f.key] ?? "");
                  const isTextarea = f.type === "textarea";
                  const isPhone = f.type === "phone";
                  const isSelect = f.type === "select";

                  return (
                    <div key={f.key} className="space-y-2">
                      <Label className="text-sm font-medium">
                        {f.label}
                        {f.required ? " *" : ""}
                      </Label>

                      {isSelect ? (
                        <Select
                          value={v}
                          onValueChange={(next) => setField(key, f.key, next)}
                        >
                          <SelectTrigger size="default" className="w-full">
                            <SelectValue placeholder={f.placeholder} />
                          </SelectTrigger>
                          <SelectContent>
                            {(f.options ?? []).map(
                              (o: { value: string; label: string }) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      ) : isTextarea ? (
                        <Textarea
                          value={v}
                          placeholder={f.placeholder}
                          onChange={(e) => setField(key, f.key, e.target.value)}
                        />
                      ) : (
                        <Input
                          value={v}
                          placeholder={f.placeholder}
                          type={f.secret ? "password" : "text"}
                          onChange={(e) => setField(key, f.key, e.target.value)}
                        />
                      )}

                      {isPhone && v && !isValidPhoneNumber(v) ? (
                        <div className="text-[13px] text-destructive">
                          Enter a valid phone number, including country code.
                        </div>
                      ) : f.help ? (
                        <div className="text-[13px] text-muted-foreground">
                          {f.help}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <DialogFooter className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => save(key)}
                    isLoading={savePending}
                    busyLabel="Saving"
                    doneLabel="Saved"
                    isDone={saveDone}
                  >
                    Save changes
                  </Button>

                  {cfg.testAction?.(row) ? (
                    <Button type="button" variant="outline" asChild>
                      <a
                        href={cfg.testAction(row)!.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {cfg.testAction(row)!.label}
                      </a>
                    </Button>
                  ) : null}
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : comingSoon ? (
          <div className="text-xs text-muted-foreground">Not available yet</div>
        ) : (
          <div className="text-xs text-muted-foreground">Nothing to set up</div>
        )}

        <FeatureCardStatus tone={!comingSoon && isConnected ? "on" : "off"}>
          {comingSoon ? "Coming soon" : statusLabel}
        </FeatureCardStatus>
      </FeatureCardFooter>

      {row?.lastError ? (
        <div className="mt-3 text-[13px] text-destructive">{row.lastError}</div>
      ) : null}

      {footer}
    </FeatureCard>
  );
}

// -----------------------------
// main component
// -----------------------------
export function PaymentMethodsClient() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  // The currencies the active store offers besides its own: what turns
  // international payments on.
  const { stores, isLoading: storesLoading } = useStores();
  const saved = useDone();
  const activeStore = stores.find((st) => st.id === activeStoreId);
  const internationalCurrencies = offeredCurrencies(
    activeStore?.defaultCurrency,
    activeStore?.supportedCurrencies,
  );
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const { canWrite } = usePaymentMethodPermissions(permissions);

  const accessToken = session?.backendTokens?.accessToken as string | undefined;
  const enabled = Boolean(activeStoreId && accessToken);

  const queryKey = ["payments", "store-methods", "admin", activeStoreId];

  const methodsQuery = useGetStorePaymentMethods(activeStoreId, axios, enabled);

  const toggleMutation = useToggleStorePaymentMethod(axios);
  const upsertGateway = useUpsertGatewayConfig(axios);
  const upsertBank = useUpsertBankTransferConfig(axios);
  const upsertWhatsApp = useUpsertWhatsAppConfig(axios);

  const [rowByKey, setRowByKey] = React.useState<
    Record<string, StorePaymentMethodRow | null>
  >({});
  const [enabledByKey, setEnabledByKey] = React.useState<
    Record<string, boolean>
  >({});
  const [formByKey, setFormByKey] = React.useState<
    Record<string, Record<string, any>>
  >({});
  const [openByKey, setOpenByKey] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    const map = rowsToMap(methodsQuery.data);
    setRowByKey(map);

    const nextEnabled: Record<string, boolean> = {};
    const nextForms: Record<string, Record<string, any>> = {};

    for (const cfg of PAYMENT_METHODS) {
      const row = map[cfg.key] ?? null;
      nextEnabled[cfg.key] = row?.isEnabled ?? false;
      nextForms[cfg.key] = cfg.fromConfig(row);
    }

    setEnabledByKey(nextEnabled);
    setFormByKey(nextForms);
  }, [methodsQuery.data]);

  const setField = (key: string, field: string, value: any) => {
    setFormByKey((p) => ({
      ...p,
      [key]: { ...(p[key] ?? {}), [field]: value },
    }));
  };

  const validate = (key: string) => {
    const cfg = PAYMENT_METHODS.find((x) => x.key === key)!;
    if (!enabledByKey[key]) return null;

    const values = formByKey[key] ?? {};
    for (const f of cfg.fields ?? []) {
      if (!f.required) continue;
      const v = String(values[f.key] ?? "").trim();
      if (!v) return `Missing required field: ${f.label}`;
      if (f.type === "phone" && !isValidPhoneNumber(v)) {
        return `Enter a valid phone number for: ${f.label}`;
      }
    }
    return null;
  };

  const toggleEnabled = async (key: string, next: boolean) => {
    const cfg = PAYMENT_METHODS.find((x) => x.key === key)!;

    setEnabledByKey((p) => ({ ...p, [key]: next }));

    try {
      await toggleMutation.mutateAsync({
        storeId: activeStoreId!,
        method: cfg.method,
        provider: cfg.provider ?? null,
        enabled: next,
      });

      await qc.invalidateQueries({ queryKey });
    } catch (e: any) {
      toast.error(
        e?.response?.data?.message ?? e?.message ?? "Failed to toggle",
      );
      setEnabledByKey((p) => ({ ...p, [key]: !next }));
    }
  };

  const save = async (key: string) => {
    const cfg = PAYMENT_METHODS.find((x) => x.key === key)!;
    const err = validate(key);
    if (err) return toast.error("Error: " + err);

    const values = formByKey[key] ?? {};
    const config = cfg.toConfig(values);

    try {
      if (cfg.method === "gateway") {
        await upsertGateway.mutateAsync({
          storeId: activeStoreId!,
          provider: cfg.provider!,
          config,
          enabled: enabledByKey[key],
        });
      } else if (cfg.method === "bank_transfer") {
        // Only the hold time — bank details live under Bank accounts, and
        // the backend keeps the rest of the saved config as it is.
        await upsertBank.mutateAsync({
          storeId: activeStoreId!,
          holdHours: config.holdHours,
          enabled: enabledByKey[key],
        });
      } else if (cfg.method === "whatsapp") {
        await upsertWhatsApp.mutateAsync({
          storeId: activeStoreId!,
          config: { phoneNumber: config.phoneNumber },
          enabled: enabledByKey[key],
        });
      } else {
        // methods with no config (cash/pos/manual) can just be toggled
        await qc.invalidateQueries({ queryKey });
      }

      await qc.invalidateQueries({ queryKey });
      saved.show(() => setOpenByKey((p) => ({ ...p, [key]: false })));
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to save");
    }
  };

  // ---------------- UI states
  if (!activeStoreId) {
    return (
      <>
        <PageHeader title="Payment methods" />
        <EmptyState
          icon={<CreditCard />}
          title="Choose a store"
          description="Each store has its own payment methods. Pick one in the store switcher."
        />
      </>
    );
  }

  if (!accessToken) {
    return (
      <>
        <PageHeader title="Payment methods" />
        <EmptyState
          icon={<CreditCard />}
          title="You've been signed out"
          description="Sign in again to change your payment methods."
        />
      </>
    );
  }

  if (methodsQuery.isLoading) return <Loading />;

  if (methodsQuery.isError) {
    const msg =
      (methodsQuery.error as any)?.response?.data?.message ??
      (methodsQuery.error as any)?.message ??
      "Refresh the page to try again.";
    return (
      <>
        <PageHeader title="Payment methods" />
        <EmptyState
          icon={<CreditCard />}
          title="Payment methods didn't load"
          description={String(msg)}
        />
      </>
    );
  }

  const online = PAYMENT_METHODS.filter((m: any) => m.category === "online");
  const manual = PAYMENT_METHODS.filter((m: any) => m.category === "manual");
  const international = PAYMENT_METHODS.filter(
    (m: any) => m.category === "international",
  );

  // The ordinary toggle-plus-credentials-dialog card. Extracted because
  // Paystack falls back to it for Enterprise merchants, who keep their own
  // API keys rather than settling through our integration.
  const renderKeysCard = (
    cfg: any,
    footer?: React.ReactNode,
    enableBlockedReason?: string | null,
  ) => (
    <PaymentMethodCard
      key={cfg.key}
      footer={footer}
      enableBlockedReason={enableBlockedReason}
      cfg={cfg}
      rowByKey={rowByKey}
      enabledByKey={enabledByKey}
      formByKey={formByKey}
      openByKey={openByKey}
      setOpenByKey={setOpenByKey}
      setField={setField}
      toggleEnabled={toggleEnabled}
      save={save}
      togglePending={toggleMutation.isPending}
      savePending={
        upsertGateway.isPending ||
        upsertBank.isPending ||
        upsertWhatsApp.isPending
      }
      saveDone={saved.isDone}
      canWrite={canWrite}
    />
  );

  const renderMethodCard = (cfg: any) => {
    // SalesCenta's international payments: nothing to connect or toggle.
    if (cfg.international) {
      return (
        <InternationalPaymentsCard
          key={cfg.key}
          cfg={cfg}
          currencies={internationalCurrencies}
          loading={storesLoading}
        />
      );
    }

    // Paystack shows one of two forms depending on the merchant's plan.
    if (cfg.planDependent) {
      return (
        <PaystackCard
          key={cfg.key}
          storeId={activeStoreId ?? null}
          axios={axios}
          enabled={enabled}
          renderKeysCard={() => renderKeysCard(cfg)}
          // Same card, no fields — which drops the Settings button, leaving
          // just the toggle. Settlement details live on the bank accounts
          // page, not here.
          renderPlainCard={(footer, description, enableBlockedReason) =>
            renderKeysCard(
              { ...cfg, fields: [], ...(description ? { description } : {}) },
              footer,
              enableBlockedReason,
            )
          }
        />
      );
    }

    return renderKeysCard(cfg);
  };

  return (
    <div>
      <PageHeader title="Payment methods" />

      {/* Manual leads: it needs only a bank account or phone number, so a
          merchant can trade the same day. Tabs match the mobile app's
          payment-methods screen, which splits the same two categories. */}
      <div>
        <Tabs defaultValue="manual" className="mt-0 gap-5">
          {/* Scrolls sideways on a phone, where all three don't fit. */}
          <div className="no-scrollbar overflow-x-auto">
            <TabsList>
              <TabsTrigger value="manual">
                <TabLabel label="Manual" count={manual.length} />
              </TabsTrigger>
              <TabsTrigger value="online">
                <TabLabel label="Online" count={online.length} />
              </TabsTrigger>
              <TabsTrigger value="international">
                <TabLabel label="International" count={international.length} />
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="manual">
            <div
              className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3"
              data-tour="payment-methods-manual"
            >
              {manual.map((cfg: any) => renderMethodCard(cfg))}
            </div>
          </TabsContent>

          <TabsContent value="online">
            <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {online.map((cfg: any) => renderMethodCard(cfg))}
            </div>
          </TabsContent>

          <TabsContent value="international">
            <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {international.map((cfg: any) => renderMethodCard(cfg))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
