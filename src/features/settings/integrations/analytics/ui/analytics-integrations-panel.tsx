/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";

import { Switch } from "@/shared/ui/switch";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Label } from "@/shared/ui/label";
import { SettingsHint, SwitchRow } from "@/shared/ui/settings-group";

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

import type {
  AnalyticsProvider,
  IntegrationRow,
} from "../types/analytics.types";
import { INTEGRATIONS } from "../config/integrations.config";

/** keep existing normalizer behavior */
function normalizeRows(input: unknown): IntegrationRow[] {
  if (Array.isArray(input)) return input as IntegrationRow[];
  if (input && typeof input === "object") {
    const maybe = input as any;
    if (Array.isArray(maybe.data)) return maybe.data as IntegrationRow[];
    if (Array.isArray(maybe.items)) return maybe.items as IntegrationRow[];
    if (Array.isArray(maybe.rows)) return maybe.rows as IntegrationRow[];
  }
  return [];
}

function buildDefaultStateFromRows(input: unknown) {
  const rows = normalizeRows(input);

  const rowsByProvider: Record<string, IntegrationRow | null> = {};
  const formByProvider: Record<string, Record<string, any>> = {};
  const enabledByProvider: Record<string, boolean> = {};
  const consentByProvider: Record<string, boolean> = {};

  for (const cfg of INTEGRATIONS) {
    const row = rows.find((r) => r.provider === cfg.provider) ?? null;
    rowsByProvider[cfg.provider] = row;
    formByProvider[cfg.provider] = cfg.fromPublicConfig(row?.publicConfig);
    enabledByProvider[cfg.provider] = row?.enabled ?? false;
    consentByProvider[cfg.provider] = row?.requiresConsent ?? false;
  }

  return {
    rowsByProvider,
    formByProvider,
    enabledByProvider,
    consentByProvider,
  };
}

export function AnalyticsIntegrationsPanel(props: {
  rows: IntegrationRow[];
  activeStoreId: string;
  accessToken: string;
  queryKey: any[];
}) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const { rows, activeStoreId, accessToken, queryKey } = props;

  const [rowsByProvider, setRowsByProvider] = React.useState<
    Record<string, IntegrationRow | null>
  >({});
  const [formByProvider, setFormByProvider] = React.useState<
    Record<string, Record<string, any>>
  >({});
  const [enabledByProvider, setEnabledByProvider] = React.useState<
    Record<string, boolean>
  >({});
  const [consentByProvider, setConsentByProvider] = React.useState<
    Record<string, boolean>
  >({});
  const [openByProvider, setOpenByProvider] = React.useState<
    Record<string, boolean>
  >({});

  React.useEffect(() => {
    const next = buildDefaultStateFromRows(rows);
    setRowsByProvider(next.rowsByProvider);
    setFormByProvider(next.formByProvider);
    setEnabledByProvider(next.enabledByProvider);
    setConsentByProvider(next.consentByProvider);
  }, [rows]);

  const saved = useDone();
  const upsertMutation = useMutation({
    mutationFn: async (payload: {
      provider: AnalyticsProvider;
      enabled: boolean;
      requiresConsent: boolean;
      publicConfig: Record<string, any>;
    }) => {
      const res = await axios.post(
        `/api/integrations/analytics/admin`,
        payload,
        {
          params: { storeId: activeStoreId },
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      return res.data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
    },
  });

  const setEnabledMutation = useMutation({
    mutationFn: async (payload: {
      provider: AnalyticsProvider;
      enabled: boolean;
    }) => {
      const res = await axios.patch(
        `/api/integrations/analytics/admin/${encodeURIComponent(
          payload.provider,
        )}/enabled`,
        { enabled: payload.enabled },
        {
          params: { storeId: activeStoreId },
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      return res.data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
    },
  });

  const setField = (provider: AnalyticsProvider, key: string, value: any) => {
    setFormByProvider((prev) => ({
      ...prev,
      [provider]: { ...(prev[provider] ?? {}), [key]: value },
    }));
  };

  const validate = (provider: AnalyticsProvider) => {
    const cfg = INTEGRATIONS.find((x) => x.provider === provider)!;
    const values = formByProvider[provider] ?? {};
    if (!enabledByProvider[provider]) return null;

    for (const f of cfg.fields) {
      if (f.type !== "text" || !f.required) continue;
      const v = String(values[f.key] ?? "").trim();
      if (!v) return `Missing required field: ${f.label}`;
    }
    return null;
  };

  const save = (provider: AnalyticsProvider) => {
    const err = validate(provider);
    if (err) {
      toast.error("Error: " + err);
      return;
    }

    const cfg = INTEGRATIONS.find((x) => x.provider === provider)!;
    const values = formByProvider[provider] ?? {};

    upsertMutation.mutate(
      {
        provider,
        enabled: !!enabledByProvider[provider],
        requiresConsent: consentByProvider[provider] ?? false,
        publicConfig: cfg.toPublicConfig(values),
      },
      {
        onSuccess: () => {
          saved.show(() =>
            setOpenByProvider((p) => ({ ...p, [provider]: false })),
          );
        },
      },
    );
  };

  const toggleEnabled = (provider: AnalyticsProvider, nextEnabled: boolean) => {
    setEnabledByProvider((p) => ({ ...p, [provider]: nextEnabled }));
    // Nothing saved to switch on yet: ask for the ID, and saving that
    // turns it on.
    if (!rowsByProvider[provider]) {
      setOpenByProvider((p) => ({ ...p, [provider]: nextEnabled }));
      return;
    }
    setEnabledMutation.mutate({ provider, enabled: nextEnabled });
  };

  return (
    <>
      {INTEGRATIONS.map((cfg) => {
        const provider = cfg.provider;
        const enabledCard = !!enabledByProvider[provider];
        const requiresConsent = consentByProvider[provider] ?? false;
        const values = formByProvider[provider] ?? {};
        const row = rowsByProvider[provider] ?? null;

        return (
          <FeatureCard key={provider}>
            <FeatureCardHeader
              icon={cfg.icon}
              iconStyle={{ color: cfg.brandColor }}
              action={
                <Switch
                  checked={enabledCard}
                  onCheckedChange={(v) => toggleEnabled(provider, v)}
                  disabled={setEnabledMutation.isPending}
                  aria-label={`Turn ${cfg.title} ${enabledCard ? "off" : "on"}`}
                />
              }
            />
            <FeatureCardTitle>{cfg.title}</FeatureCardTitle>
            <FeatureCardDescription>{cfg.description}</FeatureCardDescription>

            <FeatureCardFooter>
              <Dialog
                open={!!openByProvider[provider]}
                onOpenChange={(open) => {
                  setOpenByProvider((p) => ({ ...p, [provider]: open }));
                  // Closed without an ID: it isn't on after all.
                  if (!open && !row) {
                    setEnabledByProvider((p) => ({
                      ...p,
                      [provider]: false,
                    }));
                  }
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!enabledCard}
                  >
                    <FiSettings />
                    Settings
                  </Button>
                </DialogTrigger>

                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>{cfg.title} settings</DialogTitle>
                    <DialogDescription>
                      Copy the ID from your account, then choose when tracking
                      starts.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    {cfg.fields
                      .filter((f) => f.type !== "switch")
                      .map((f) => {
                        const v = String(values[f.key] ?? "");
                        return (
                          <div key={f.key} className="space-y-2">
                            <Label className="text-sm font-medium">
                              {f.label}
                              {f.required ? " *" : ""}
                            </Label>
                            <Input
                              value={v}
                              placeholder={f.placeholder}
                              onChange={(e) =>
                                setField(provider, f.key, e.target.value)
                              }
                            />
                            <SettingsHint>
                              {[f.help, f.patternHint]
                                .filter(Boolean)
                                .join(" ")}
                            </SettingsHint>
                          </div>
                        );
                      })}

                    <div className="border-t pt-4">
                      <SwitchRow
                        label="Ask customers first"
                        description="Shows a cookie message on your website. Tracking starts only once a customer accepts, so you'll count fewer people."
                        checked={requiresConsent}
                        onCheckedChange={(v) =>
                          setConsentByProvider((p) => ({
                            ...p,
                            [provider]: v,
                          }))
                        }
                      />
                    </div>
                    <SettingsHint>
                      A card order counts as a sale once it&apos;s paid. A bank
                      transfer or cash order counts when it&apos;s placed, so your
                      totals here can be higher than what you receive. WhatsApp
                      orders aren&apos;t counted.
                    </SettingsHint>
                  </div>

                  <DialogFooter className="items-center gap-3">
                    <span className="text-[13px] text-muted-foreground">
                      {row?.id ? "Saved" : "Not saved yet"}
                    </span>
                    <Button
                      type="button"
                      onClick={() => save(provider)}
                      isLoading={upsertMutation.isPending}
                      busyLabel="Saving"
                      doneLabel="Saved"
                      isDone={saved.isDone}
                    >
                      Save changes
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </FeatureCardFooter>
          </FeatureCard>
        );
      })}
    </>
  );
}
