"use client";

import * as React from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { ConfirmDelete } from "@/shared/ui/confirm-delete";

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

  const connection = data?.connection ?? null;

  return (
    <>
      <FeatureCard>
        <FeatureCardHeader
          icon={
            <Image
              src="/images/centahr-icon.png"
              alt=""
              width={24}
              height={24}
            />
          }
        />
        <FeatureCardTitle>CentaHR</FeatureCardTitle>
        <FeatureCardDescription>
          {connection
            ? `Connected${connection.connectedBy ? ` by ${connection.connectedBy}` : ""} on ${day(connection.connectedAt)}. CentaHR invites new hires, changes access you confirm there, and switches off people who leave.`
            : "Staff access follows HR: people get SalesCenta when they're hired and lose it the day they leave. To connect, open CentaHR and go to Settings → Integrations → SalesCenta."}
        </FeatureCardDescription>

        <FeatureCardFooter>
          <div className="flex flex-wrap items-center gap-2">
            {connection && data?.canManage ? (
              <Button
                type="button"
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirming(true)}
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

      <ConfirmDelete
        open={confirming}
        onOpenChange={setConfirming}
        title="Disconnect CentaHR?"
        description="CentaHR stops changing access here straight away, so people who leave won't be switched off for you. Nobody loses access because of this, and the owner can connect it again from CentaHR."
        label="Yes, disconnect"
        busyLabel="Disconnecting"
        doneLabel="Disconnected"
        onConfirm={() => axios.delete("/api/integrations/centahr/settings")}
        onDeleted={() => void qc.invalidateQueries({ queryKey: QUERY_KEY })}
      />
    </>
  );
}
