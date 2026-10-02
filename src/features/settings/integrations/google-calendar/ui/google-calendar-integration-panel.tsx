/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";

import { SiGooglecalendar } from "react-icons/si";
import { GoogleCalendarRow } from "../types/types";

export function GoogleCalendarIntegrationPanel(props: {
  row: GoogleCalendarRow | null;
  activeStoreId: string;
  accessToken: string;
  queryKey: any[];
}) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const { row, activeStoreId, accessToken, queryKey } = props;

  const connected = !!row?.id;

  const [localEnabled, setLocalEnabled] = React.useState(false);

  React.useEffect(() => {
    setLocalEnabled(!!row?.isActive);
  }, [row]);

  // The OAuth callback page (backend) closes itself and posts this message
  // to window.opener on success — listen for it so the panel refreshes
  // automatically instead of requiring the merchant to reopen/refresh
  // manually (the Zoho panel doesn't do this yet; worth backporting there
  // too once this is proven out).
  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "GOOGLE_CALENDAR_OAUTH_SUCCESS") {
        qc.invalidateQueries({ queryKey });
        toast.success("Google Calendar connected");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [qc, queryKey]);

  const setEnabledMutation = useMutation({
    mutationFn: async (payload: { enabled: boolean }) => {
      const res = await axios.patch(
        `/api/integrations/google-calendar/admin/enabled`,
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

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.delete(
        `/api/integrations/google-calendar/admin`,
        {
          params: { storeId: activeStoreId },
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      return res.data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      toast.success("Google Calendar disconnected");
    },
  });

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.get(`/api/integrations/google-calendar/connect`, {
        params: { storeId: activeStoreId },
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
        "Failed to start Google Calendar connect";
      toast.error(String(msg));
    },
  });

  const toggleEnabled = (nextEnabled: boolean) => {
    setLocalEnabled(nextEnabled);
    setEnabledMutation.mutate({ enabled: nextEnabled });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-[15px] font-semibold">
          Google Calendar integration
        </h2>
        <p className="text-sm text-muted-foreground">
          Automatically push bookings made through your store to your connected
          Google Calendar.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FeatureCard>
          <FeatureCardHeader
            icon={<SiGooglecalendar />}
            iconStyle={{ color: "#4285F4" }}
            action={
              <Switch
                checked={connected ? localEnabled : false}
                onCheckedChange={toggleEnabled}
                disabled={!connected || setEnabledMutation.isPending}
                aria-label="Sync bookings to Google Calendar"
              />
            }
          />
          <FeatureCardTitle>Google Calendar</FeatureCardTitle>
          <FeatureCardDescription>
            New bookings, changes, and cancellations sync to your calendar
            automatically.
          </FeatureCardDescription>

          {/* Which account it's connected to, and the last sync error if
              there was one; the connection itself is the status below. */}
          {connected && (row?.googleAccountEmail || row?.lastError) ? (
            <div className="mt-3 space-y-1 text-xs text-muted-foreground">
              {row?.googleAccountEmail ? (
                <div>Account: {row.googleAccountEmail}</div>
              ) : null}
              {row?.lastError ? (
                <div className="text-red-600">Last error: {row.lastError}</div>
              ) : null}
            </div>
          ) : null}

          <FeatureCardFooter>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="clean"
                size="sm"
                onClick={() => connectMutation.mutate()}
                disabled={connectMutation.isPending}
              >
                {connectMutation.isPending
                  ? "Redirecting…"
                  : connected
                    ? "Reconnect"
                    : "Connect"}
              </Button>

              {connected && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => disconnectMutation.mutate()}
                  disabled={disconnectMutation.isPending}
                >
                  {disconnectMutation.isPending
                    ? "Disconnecting…"
                    : "Disconnect"}
                </Button>
              )}
            </div>
            <FeatureCardStatus tone={connected ? "on" : "off"}>
              {connected ? "Connected" : "Not connected"}
            </FeatureCardStatus>
          </FeatureCardFooter>
        </FeatureCard>
      </div>
    </div>
  );
}
