"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PiUsersThree } from "react-icons/pi";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";

type CentahrSettings = {
  connection: {
    connectedAt: string;
    lastUsedAt: string | null;
    connectedBy: string | null;
  } | null;
  canManage: boolean;
};

const QUERY_KEY = ["integrations", "centahr", "settings"] as const;

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/**
 * "Connected to CentaHR" in Settings → Integrations. The connection is
 * made from CentaHR (Settings → Integrations → SalesCenta), which sends
 * the owner to /connect/centahr to approve; here they see it and can
 * disconnect it. Company-wide, so it doesn't follow the store switcher.
 */
export function CentahrIntegrationPanel() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const [confirming, setConfirming] = React.useState(false);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await axios.get("/api/integrations/centahr/settings");
      return res.data?.data as CentahrSettings;
    },
  });

  const disconnect = useMutation({
    mutationFn: async () => {
      await axios.delete("/api/integrations/centahr/settings");
    },
    onSuccess: async () => {
      setConfirming(false);
      await qc.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("CentaHR disconnected");
    },
    onError: () => toast.error("CentaHR couldn't be disconnected. Try again."),
  });

  const connection = data?.connection ?? null;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-base font-semibold">CentaHR</h2>
        <p className="text-sm text-muted-foreground">
          Staff access follows HR: people get SalesCenta when they&apos;re
          hired, and lose it the day they leave.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FeatureCard>
          <FeatureCardHeader
            icon={<PiUsersThree />}
            iconStyle={{ color: "#0050a3" }}
          />
          <FeatureCardTitle>CentaHR</FeatureCardTitle>
          <FeatureCardDescription>
            {connection
              ? `Connected${connection.connectedBy ? ` by ${connection.connectedBy}` : ""} on ${day(connection.connectedAt)}. CentaHR invites new hires, changes access you confirm there, and switches off people who leave.`
              : "Connect from CentaHR: go to Settings → Integrations → SalesCenta there. You'll come back here to approve it."}
          </FeatureCardDescription>

          <FeatureCardFooter>
            <div className="flex flex-wrap items-center gap-2">
              {connection && data?.canManage ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirming(true)}
                  disabled={disconnect.isPending}
                >
                  Disconnect
                </Button>
              ) : null}
            </div>
            <FeatureCardStatus tone={connection ? "on" : "off"}>
              {isLoading
                ? "Checking…"
                : connection
                  ? "Connected"
                  : "Not connected"}
            </FeatureCardStatus>
          </FeatureCardFooter>
        </FeatureCard>
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect CentaHR?</AlertDialogTitle>
            <AlertDialogDescription>
              CentaHR stops changing access here straight away, so people who
              leave won&apos;t be switched off for you. Nobody loses access
              because of this, and the owner can connect it again from
              CentaHR.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                disconnect.mutate();
              }}
              disabled={disconnect.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {disconnect.isPending ? "Disconnecting…" : "Yes, disconnect"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
