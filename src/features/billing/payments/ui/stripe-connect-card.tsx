"use client";

import { useState } from "react";
import type { AxiosInstance } from "axios";
import { FiExternalLink, FiLink, FiAlertCircle } from "react-icons/fi";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import { Button } from "@/shared/ui/button";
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
import type { PaymentIntegrationCard } from "../types/payment-methods.type";
import {
  useStripeConnectStatus,
  useStartStripeOnboarding,
  useOpenStripeDashboard,
  useDisconnectStripe,
} from "../hooks/use-stripe-connect";

// Stripe's requirement keys are dotted machine strings
// ("individual.verification.document"). Merchants shouldn't have to read
// those, so flatten to something plain.
function humanizeRequirement(key: string) {
  const cleaned = key
    .replace(/^individual\./, "")
    .replace(/^business_profile\./, "")
    .replace(/^company\./, "")
    .replace(/_/g, " ")
    .replace(/\./g, " ");
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Stripe's card, which behaves unlike every other method on this page.
 *
 * The others toggle on and open a credentials dialog. Stripe onboards
 * through Connect — the merchant authorises us inside Stripe's own hosted
 * flow and never handles API keys — so this renders a
 * connect/manage/disconnect lifecycle instead.
 *
 * Three states worth distinguishing, because "connected" alone is
 * misleading: not connected, connected but not yet able to take payments
 * (Stripe still wants documents, or is reviewing them), and live.
 */
export function StripeConnectCard({
  cfg,
  storeId,
  axios,
  enabled,
  canWrite,
}: {
  cfg: PaymentIntegrationCard;
  storeId: string | null;
  axios: AxiosInstance;
  enabled: boolean;
  canWrite: boolean;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const statusQuery = useStripeConnectStatus(storeId, axios, enabled);
  const startOnboarding = useStartStripeOnboarding(axios);
  const openDashboard = useOpenStripeDashboard(axios);
  const disconnect = useDisconnectStripe(axios);

  const status = statusQuery.data;
  const connected = !!status?.connected;
  const ready = !!status?.readyForCheckout;
  const pending = connected && !ready;

  const busy =
    statusQuery.isLoading ||
    startOnboarding.isPending ||
    openDashboard.isPending ||
    disconnect.isPending;

  const statusLabel = statusQuery.isLoading
    ? "Checking…"
    : ready
      ? "Connected"
      : pending
        ? "Finishing setup"
        : "Not connected";

  return (
    <FeatureCard>
      <FeatureCardHeader
        icon={
          typeof cfg.icon === "string" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cfg.icon} alt={cfg.title} />
          ) : (
            cfg.icon
          )
        }
        // No switch here (Stripe is connected, not toggled), so the
        // status takes its place, as a dot and a word like the other
        // payment cards rather than a tinted pill.
        action={
          <FeatureCardStatus tone={ready ? "on" : pending ? "pending" : "off"}>
            {statusLabel}
          </FeatureCardStatus>
        }
      />
      <FeatureCardTitle>{cfg.title}</FeatureCardTitle>
      <FeatureCardDescription>
        {pending
          ? "Stripe still needs a few details before you can take payments."
          : cfg.description}
      </FeatureCardDescription>

      <div>
        {/* What Stripe is actually waiting on. Without this a merchant sees
            "finishing setup" with no idea what to do next. */}
        {pending && !!status?.requirementsDue?.length && (
          <div className="mt-3 rounded-md bg-muted p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <FiAlertCircle className="h-3.5 w-3.5" />
              Outstanding
            </div>
            <ul className="mt-1.5 space-y-0.5">
              {status.requirementsDue.slice(0, 4).map((req) => (
                <li key={req} className="text-xs text-muted-foreground">
                  • {humanizeRequirement(req)}
                </li>
              ))}
              {status.requirementsDue.length > 4 && (
                <li className="text-xs text-muted-foreground">
                  • and {status.requirementsDue.length - 4} more
                </li>
              )}
            </ul>
          </div>
        )}

        {statusQuery.isError && (
          <div className="mt-3 text-xs text-red-600">
            Couldn&apos;t load Stripe status. Refresh to try again.
          </div>
        )}
      </div>

      <FeatureCardFooter className="justify-start gap-2">
        {!connected && (
          <Button
            type="button"
            size="sm"
            disabled={busy || !canWrite || !storeId}
            onClick={() => storeId && startOnboarding.mutate(storeId)}
            className="inline-flex items-center gap-2"
          >
            <FiLink className="h-4 w-4" />
            {startOnboarding.isPending ? "Redirecting…" : "Connect Stripe"}
          </Button>
        )}

        {pending && (
          <Button
            type="button"
            size="sm"
            disabled={busy || !canWrite || !storeId}
            onClick={() => storeId && startOnboarding.mutate(storeId)}
          >
            {startOnboarding.isPending ? "Redirecting…" : "Finish setup"}
          </Button>
        )}

        {connected && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !storeId}
              onClick={() => storeId && openDashboard.mutate(storeId)}
              className="inline-flex items-center gap-2"
            >
              <FiExternalLink className="h-4 w-4" />
              Stripe dashboard
            </Button>

            {canWrite && (
              <Button
                type="button"
                variant="clean"
                size="sm"
                disabled={busy}
                onClick={() => setConfirmOpen(true)}
                className="text-red-600 hover:text-red-700"
              >
                Disconnect
              </Button>
            )}
          </>
        )}
      </FeatureCardFooter>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Stripe?</AlertDialogTitle>
            <AlertDialogDescription>
              Card payments will stop immediately. Your Stripe account and its
              payout history stay intact, and you can reconnect at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => storeId && disconnect.mutate(storeId)}
              className="bg-red-600 hover:bg-red-700"
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FeatureCard>
  );
}
