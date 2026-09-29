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
import { StripeConnectCard } from "./stripe-connect-card";
import { PaystackCard } from "./paystack-card";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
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
import { MdErrorOutline, MdCheckCircle } from "react-icons/md";
import { FaCreditCard, FaMoneyBillWave, FaUniversity } from "react-icons/fa";
import { FaWhatsapp } from "react-icons/fa6";
import { SiStripe } from "react-icons/si";
import { SettingsHero, type HeroIconSpec } from "@/shared/ui/settings-hero";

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
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/lib/utils";
import { getConnectionStatusVariant } from "@/shared/lib/status-variants";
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
  // string → image
  if (typeof icon === "string") {
    return (
      <div className="relative h-10 w-10 flex items-center justify-center">
        <Image src={icon} alt={alt} fill className="object-contain" />
      </div>
    );
  }

  // React node → icon
  return <div className="text-2xl">{icon}</div>;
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
  const statusLabel = isConnected ? "Connected" : "not connected";

  return (
    <div
      className={cn(
        "border rounded-lg p-5 shadow-sm mb-5 h-full flex flex-col justify-between",
        comingSoon && "opacity-70",
      )}
    >
      {/* top row: icon + name (left), toggle (right) */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 mb-2">
            <PaymentMethodIcon icon={cfg.icon} alt={cfg.title} />
            <div className="min-w-0">
              <div className="text-xl font-semibold truncate">{cfg.title}</div>
            </div>
          </div>

          <Switch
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
        </div>

        {/* description */}
        <div className="mt-2 text-sm text-muted-foreground">
          {cfg.description}
        </div>
      </div>
      {/* bottom row: settings (left) + status badge (right) */}
      <div className="mt-4 flex items-center justify-between gap-3">
        {hasSettings && canWrite ? (
          <Dialog
            open={!!openByKey[key]}
            onOpenChange={(open) =>
              setOpenByKey((p) => ({ ...p, [key]: open }))
            }
          >
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="clean"
                size="sm"
                className="inline-flex items-center gap-2"
              >
                <FiSettings className="h-4 w-4" />
                Settings
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{cfg.title} settings</DialogTitle>
                <DialogDescription>
                  {cfg.settingsDescription ??
                    "Add the required configuration for this payment method."}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {cfg.fields.map((f: any) => {
                  const v = String(values[f.key] ?? "");
                  const isTextarea = f.type === "textarea";
                  const isPhone = f.type === "phone";
                  const isSelect = f.type === "select";

                  return (
                    <div key={f.key} className="space-y-1">
                      <Label className="text-sm font-medium">
                        {f.label}
                        {f.required ? " *" : ""}
                      </Label>

                      {isSelect ? (
                        <Select
                          value={v}
                          onValueChange={(next) => setField(key, f.key, next)}
                        >
                          <SelectTrigger className="w-full">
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
                        <div className="text-xs text-red-600">
                          Enter a valid phone number, including country code.
                        </div>
                      ) : f.help ? (
                        <div className="text-xs text-muted-foreground">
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
                    disabled={savePending}
                    variant="clean"
                  >
                    {savePending ? "Saving…" : "Save"}
                  </Button>

                  {cfg.testAction?.(row) ? (
                    <Button type="button" variant="clean" size="sm" asChild>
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
          <div className="text-xs text-muted-foreground">
            Not available yet
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">
            No settings required
          </div>
        )}

        {comingSoon ? (
          <Badge
            variant="secondary"
            icon={false}
            className="gap-1.5 rounded-full py-1 text-xs font-medium"
          >
            Coming soon
          </Badge>
        ) : (
          <Badge
            variant={getConnectionStatusVariant(isConnected)}
            icon={false}
            className="gap-1.5 rounded-full py-1 text-xs font-medium"
          >
            {isConnected ? (
              <MdCheckCircle className="h-3.5 w-3.5" />
            ) : (
              <MdErrorOutline className="h-3.5 w-3.5" />
            )}
            {statusLabel}
          </Badge>
        )}
      </div>

      {/* error (keep under, optional) */}
      {row?.lastError ? (
        <div className="mt-2 text-xs text-red-600">{row.lastError}</div>
      ) : null}

      {footer}
    </div>
  );
}

// -----------------------------
// hero
// -----------------------------

/**
 * Same header as Plugins and Integrations: this page asks the same
 * question — which ways can customers pay me, and is it safe to switch
 * them on — so it gets the same explainer. Icons dim until a method is on.
 */
function PaymentMethodsHero({
  enabledByKey,
  rowByKey,
}: {
  enabledByKey: Record<string, boolean>;
  rowByKey: Record<string, StorePaymentMethodRow | null>;
}) {
  // Stripe counts as on only once its account can take charges — the
  // same test checkout uses. A row switched on under the old API-key
  // setup has no connected account and isn't live.
  const stripeConfig = rowByKey["gateway:stripe"]?.config;
  const isActive = (key: string) =>
    key === "gateway:stripe"
      ? !!enabledByKey[key] &&
        !!stripeConfig?.accountId &&
        stripeConfig?.chargesEnabled !== false
      : !!enabledByKey[key];

  // No Paystack mark in react-icons, so a card in Paystack's blue.
  const icons: HeroIconSpec[] = [
    { key: "bank_transfer", icon: FaUniversity, accent: "#2563EB" },
    { key: "cash", icon: FaMoneyBillWave, accent: "#16A34A" },
    { key: "whatsapp", icon: FaWhatsapp, accent: "#25D366" },
    { key: "gateway:stripe", icon: SiStripe, accent: "#635BFF" },
    { key: "gateway:paystack", icon: FaCreditCard, accent: "#0BA4DB" },
  ].map((spec) => ({ ...spec, active: isActive(spec.key) }));

  return (
    <SettingsHero
      title="Payment methods"
      tagline="Choose how customers pay you."
      icons={icons}
    >
      <p className="text-base leading-relaxed text-foreground/80">
        Bank transfer, WhatsApp and cash need nothing but your details — start
        selling today. Add card payments whenever you&apos;re ready.
      </p>
    </SettingsHero>
  );
}

// -----------------------------
// main component
// -----------------------------
export function PaymentMethodsClient() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();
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
        e?.response?.data?.message ?? e?.message ?? "Failed to toggle"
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
      setOpenByKey((p) => ({ ...p, [key]: false }));
      toast.success("Saved");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to save");
    }
  };

  // ---------------- UI states
  if (!activeStoreId) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2 text-yellow-700">
          <MdErrorOutline size={20} />
          <span className="font-medium">No active store selected</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Select a store to manage payment methods.
        </p>
      </div>
    );
  }

  if (!accessToken) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2 text-yellow-700">
          <MdErrorOutline size={20} />
          <span className="font-medium">Not authenticated</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Please sign in again to manage payment methods.
        </p>
      </div>
    );
  }

  if (methodsQuery.isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  }

  if (methodsQuery.isError) {
    const msg =
      (methodsQuery.error as any)?.response?.data?.message ??
      (methodsQuery.error as any)?.message ??
      "Failed to load";
    return (
      <div className="p-8">
        <div className="flex items-center gap-2 text-red-600">
          <MdErrorOutline size={20} />
          <span className="font-medium">Error</span>
        </div>
        <p className="mt-2 text-sm">{String(msg)}</p>
      </div>
    );
  }

  const online = PAYMENT_METHODS.filter((m: any) => m.category === "online");
  const manual = PAYMENT_METHODS.filter((m: any) => m.category === "manual");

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
      savePending={upsertGateway.isPending || upsertBank.isPending || upsertWhatsApp.isPending}
      canWrite={canWrite}
    />
  );

  const renderMethodCard = (cfg: any) => {
    // Stripe onboards via Connect — no keys at all.
    if (cfg.connectFlow) {
      return (
        <StripeConnectCard
          key={cfg.key}
          cfg={cfg}
          storeId={activeStoreId ?? null}
          axios={axios}
          enabled={enabled}
          canWrite={canWrite}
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
    <div className="mx-auto space-y-6 ">
      <PaymentMethodsHero enabledByKey={enabledByKey} rowByKey={rowByKey} />

      {/* Manual leads: it needs only a bank account or phone number, so a
          merchant can trade the same day. Tabs match the mobile app's
          payment-methods screen, which splits the same two categories. */}
      <div className="md:max-w-4xl">
        <Tabs defaultValue="manual" className="space-y-6">
          <TabsList className="flex justify-start">
            <TabsTrigger value="manual">
              <TabLabel label="Manual" count={manual.length} />
            </TabsTrigger>
            <TabsTrigger value="online">
              <TabLabel label="Online" count={online.length} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="manual">
            <div
              className="grid gap-4 md:grid-cols-2 items-stretch"
              data-tour="payment-methods-manual"
            >
              {manual.map((cfg: any) =>
                renderMethodCard(cfg),
              )}
            </div>
          </TabsContent>

          <TabsContent value="online">
            <div className="grid gap-4 md:grid-cols-2 items-stretch">
              {online.map((cfg: any) =>
                renderMethodCard(cfg),
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
