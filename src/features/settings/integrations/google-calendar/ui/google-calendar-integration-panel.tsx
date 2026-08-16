/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";

import { MdCheckCircle } from "react-icons/md";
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
      const res = await axios.delete(`/api/integrations/google-calendar/admin`, {
        params: { storeId: activeStoreId },
        headers: { Authorization: `Bearer ${accessToken}` },
      });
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
        <h1 className="text-base font-semibold">Google Calendar integration</h1>
        <p className="text-sm text-muted-foreground">
          Automatically push bookings made through your store to your
          connected Google Calendar.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="border rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3 mr-2">
            <div className="shrink-0 mt-0.5" style={{ color: "#4285F4" }}>
              <SiGooglecalendar size={60} />
            </div>

            <div className="shrink-0">
              <Switch
                checked={connected ? localEnabled : false}
                onCheckedChange={toggleEnabled}
                disabled={!connected || setEnabledMutation.isPending}
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="text-base font-semibold leading-none truncate">
              Google Calendar
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              New bookings, changes, and cancellations sync to your calendar
              automatically.
            </div>
          </div>

          <div className="mt-4 text-xs text-muted-foreground">
            {connected ? (
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1 text-green-600">
                  <MdCheckCircle className="h-4 w-4" />
                  Connected
                </div>

                {row?.googleAccountEmail ? (
                  <div>Account: {row.googleAccountEmail}</div>
                ) : null}

                {row?.lastError ? (
                  <div className="text-red-600">
                    Last error: {row.lastError}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-1">
                <div className="text-muted-foreground">Not connected</div>
                <div>Click &ldquo;Connect&rdquo; to authorize Google Calendar.</div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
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
        </div>
      </div>
    </div>
  );
}
