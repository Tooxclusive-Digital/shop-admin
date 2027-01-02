"use client";

import * as React from "react";
import Link from "next/link";
import { SiInstagram } from "react-icons/si";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { agentPaths } from "@/features/agent/agent-paths";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import { ConfirmDelete } from "@/shared/ui/confirm-delete";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import {
  useConnectInstagram,
  useInstagramStatus,
} from "../hooks/use-instagram";
import { ChooseInstagramDialog } from "./choose-instagram-dialog";

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/**
 * The store's Instagram in Settings → Integrations: connect it and its
 * DMs land in Chats. Owners and managers connect; anyone who sees Chats
 * sees which account it is. Nothing shows until the company can connect.
 */
export function InstagramIntegrationPanel({ storeId }: { storeId: string }) {
  const { permissions } = useAuthPermissions();
  const canManage = permissions.includes("inbox.manage");
  const { data, isLoading } = useInstagramStatus(storeId);
  const connect = useConnectInstagram(storeId);
  const [confirming, setConfirming] = React.useState(false);

  const account = data?.account ?? null;
  if (isLoading || !data || (!data.available && !account)) return null;

  const broken = account?.status === "needs_reconnect";
  const handle = account?.username ? `@${account.username}` : "Your account";
  const finishing = connect.complete.isPending;
  const leaving = connect.start.isPending || connect.start.isSuccess;

  return (
    <>
      <FeatureCard>
        <FeatureCardHeader
          icon={<SiInstagram />}
          iconStyle={{ color: "var(--channel-instagram)" }}
        />
        <FeatureCardTitle>Instagram</FeatureCardTitle>
        <FeatureCardDescription>
          {broken
            ? `Instagram stopped accepting the sign-in for ${handle}, so new messages aren't coming into Chats. Connect it again to carry on.`
            : account
              ? "Messages to your Instagram come into Chats, where your team replies."
              : "Messages to your Instagram come into Chats, beside your website's. It needs a Business or Creator account."}
        </FeatureCardDescription>

        {account && (
          <div className="mt-3 space-y-2 text-[13px] text-muted-foreground">
            <div className="flex items-center gap-2.5">
              {account.pictureUrl && (
                <AppImage
                  src={account.pictureUrl}
                  alt=""
                  width={36}
                  height={36}
                  className="size-9 shrink-0 rounded-full object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{handle}</p>
                <p className="truncate">
                  Connected
                  {account.connectedBy
                    ? ` by ${account.connectedBy}`
                    : ""}, {day(account.connectedAt)}
                </p>
              </div>
            </div>
            {!broken && (
              <p>
                To have your assistant answer, switch on Instagram in{" "}
                <Link
                  href={agentPaths.settings}
                  className="font-medium text-primary hover:underline"
                >
                  its settings
                </Link>
                . Turn off automatic replies in the Instagram app first: they
                count as you answering, so the assistant stops.
              </p>
            )}
          </div>
        )}
        {connect.error && (
          <p role="alert" className="mt-3 text-[13px] text-destructive">
            {connect.error}
          </p>
        )}

        <FeatureCardFooter>
          <div className="flex flex-wrap items-center gap-2">
            {/* To change the account, disconnect this one first. */}
            {canManage && data.available && (!account || broken) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => connect.start.mutate()}
                isLoading={leaving || finishing}
                busyLabel={finishing ? "Connecting" : "Opening Meta"}
              >
                {account ? "Reconnect" : "Connect"}
              </Button>
            )}
            {canManage && account && (
              <Button
                type="button"
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirming(true)}
              >
                Disconnect
              </Button>
            )}
          </div>
          <FeatureCardStatus tone={broken ? "pending" : account ? "on" : "off"}>
            {broken ? "Not working" : account ? "Connected" : "Not connected"}
          </FeatureCardStatus>
        </FeatureCardFooter>
      </FeatureCard>

      <ChooseInstagramDialog
        choice={connect.choice}
        onClose={connect.closeChoice}
        choose={connect.choose}
      />

      <ConfirmDelete
        open={confirming}
        onOpenChange={setConfirming}
        title="Disconnect Instagram?"
        description={`New messages to ${handle === "Your account" ? "this account" : handle} stop coming into Chats, and nobody can reply to them from here. The chats already there stay, to read. Nothing changes on Instagram.`}
        label="Yes, disconnect"
        busyLabel="Disconnecting"
        doneLabel="Disconnected"
        onConfirm={connect.disconnect}
        onDeleted={connect.refresh}
      />
    </>
  );
}
