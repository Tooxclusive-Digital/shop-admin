// app/(admin)/integrations/_components/zoho-integration-panel.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Switch } from "@/shared/ui/switch";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SettingsHint } from "@/shared/ui/settings-group";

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
import { SiZoho } from "react-icons/si";
import { ZohoRegion, ZohoRow } from "../types/types";

const REGIONS: { value: ZohoRegion; label: string }[] = [
  { value: "com", label: "Global (.com)" },
  { value: "eu", label: "Europe (.eu)" },
  { value: "in", label: "India (.in)" },
  { value: "com.au", label: "Australia (.com.au)" },
  { value: "jp", label: "Japan (.jp)" },
  { value: "ca", label: "Canada (.ca)" },
  { value: "sa", label: "Saudi Arabia (.sa)" },
];

export function ZohoIntegrationPanel(props: {
  row: ZohoRow | null;
  activeStoreId: string;
  accessToken: string;
  queryKey: any[];
}) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const { row, activeStoreId, accessToken, queryKey } = props;

  const connected = !!row?.id;

  const [open, setOpen] = React.useState(false);
  const [localEnabled, setLocalEnabled] = React.useState(false);

  const [region, setRegion] = React.useState<ZohoRegion>("com");
  const [orgId, setOrgId] = React.useState("");
  const [orgName, setOrgName] = React.useState("");

  React.useEffect(() => {
    if (!row) {
      setLocalEnabled(false);
      setRegion("com");
      setOrgId("");
      setOrgName("");
      return;
    }
    setLocalEnabled(!!row.isActive);
    setRegion((row.region as ZohoRegion) ?? "com");
    setOrgId(String(row.zohoOrganizationId ?? ""));
    setOrgName(String(row.zohoOrganizationName ?? ""));
  }, [row]);

  const setEnabledMutation = useMutation({
    mutationFn: async (payload: { enabled: boolean }) => {
      const res = await axios.patch(
        `/api/integrations/zoho/admin/enabled`,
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

  const saved = useDone();
  const updateMutation = useMutation({
    mutationFn: async (payload: {
      region?: ZohoRegion;
      zohoOrganizationId?: string;
      zohoOrganizationName?: string;
    }) => {
      const res = await axios.patch(`/api/integrations/zoho/admin`, payload, {
        params: { storeId: activeStoreId },
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      saved.show(() => setOpen(false));
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.delete(`/api/integrations/zoho/admin`, {
        params: { storeId: activeStoreId },
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      toast.success("Zoho disconnected");
      setOpen(false);
    },
  });

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.get(`/api/integrations/zoho/connect`, {
        params: { storeId: activeStoreId, region },
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data?.data?.url as string;
    },
    onSuccess: (url) => {
      if (!url) {
        toast.error("Missing connect URL from backend");
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    },
    onError: (e: any) => {
      const msg =
        e?.response?.data?.message ??
        e?.message ??
        "Failed to start Zoho connect";
      toast.error(String(msg));
    },
  });

  const toggleEnabled = (nextEnabled: boolean) => {
    setLocalEnabled(nextEnabled);
    setEnabledMutation.mutate({ enabled: nextEnabled });
  };

  const save = () => {
    updateMutation.mutate({
      region,
      zohoOrganizationId: orgId.trim() || undefined,
      zohoOrganizationName: orgName.trim() || undefined,
    });
  };

  return (
    <FeatureCard>
      <FeatureCardHeader
        icon={<SiZoho />}
        // A wide wordmark rather than a square glyph, so it needs
        // more of the tile than the 20px icons beside it.
        iconClassName="[&_svg]:size-8"
        iconStyle={{ color: "#E42527" }}
        action={
          <Switch
            checked={connected ? localEnabled : false}
            onCheckedChange={toggleEnabled}
            disabled={!connected || setEnabledMutation.isPending}
            aria-label="Turn Zoho Books sync on or off"
          />
        }
      />
      <FeatureCardTitle>Zoho Books</FeatureCardTitle>
      <FeatureCardDescription>
        Send your quotes to Zoho Books, turn them into sales orders and ask for
        payment.
      </FeatureCardDescription>

      {/* Which organisation it's connected to, and the last sync error
              if there was one; the connection itself is the status below. */}
      {connected &&
      (row?.zohoOrganizationName ||
        row?.zohoOrganizationId ||
        row?.lastError) ? (
        <div className="mt-3 space-y-1 text-xs text-muted-foreground">
          {row?.zohoOrganizationName ? (
            <div>Organisation: {row.zohoOrganizationName}</div>
          ) : row?.zohoOrganizationId ? (
            <div>Organisation ID: {String(row.zohoOrganizationId)}</div>
          ) : null}
          {row?.lastError ? (
            <div className="text-destructive">Last error: {row.lastError}</div>
          ) : null}
        </div>
      ) : null}

      <FeatureCardFooter>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => connectMutation.mutate()}
            disabled={connectMutation.isPending}
          >
            {connectMutation.isPending
              ? "Redirecting…"
              : connected
                ? "Reconnect"
                : "Connect"}
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" disabled={!connected}>
                <FiSettings />
                Settings
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Zoho Books settings</DialogTitle>
                <DialogDescription>
                  Which Zoho account your quotes go to.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="zoho-region">Region</Label>
                  <Select
                    value={region}
                    onValueChange={(v) => v && setRegion(v as ZohoRegion)}
                  >
                    <SelectTrigger
                      id="zoho-region"
                      size="default"
                      className="w-full"
                    >
                      <SelectValue placeholder="Choose" />
                    </SelectTrigger>
                    <SelectContent>
                      {REGIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <SettingsHint>
                    The ending of the web address you sign in to Zoho with.
                  </SettingsHint>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zoho-org-id">Organisation ID</Label>
                  <Input
                    id="zoho-org-id"
                    value={orgId}
                    onChange={(e) => setOrgId(e.target.value)}
                  />
                  <SettingsHint>
                    Optional. You can leave this until after you connect.
                  </SettingsHint>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zoho-org-name">Organisation name</Label>
                  <Input
                    id="zoho-org-name"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => disconnectMutation.mutate()}
                  isLoading={disconnectMutation.isPending}
                >
                  Disconnect
                </Button>
                <Button
                  type="button"
                  onClick={save}
                  isLoading={updateMutation.isPending}
                  busyLabel="Saving"
                  doneLabel="Saved"
                  isDone={saved.isDone}
                >
                  Save changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <FeatureCardStatus tone={connected ? "on" : "off"}>
          {connected ? "Connected" : "Not connected"}
        </FeatureCardStatus>
      </FeatureCardFooter>
    </FeatureCard>
  );
}
