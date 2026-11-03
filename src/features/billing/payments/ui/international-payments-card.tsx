"use client";

import { AppImage } from "@/shared/ui/app-image";
import Link from "next/link";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardStatus,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import { Button } from "@/shared/ui/button";
import type { PaymentIntegrationCard } from "../types/payment-methods.type";

/**
 * International card payments, taken by SalesCenta on its own Stripe
 * account with SalesCenta as the seller (docs/sell-abroad/plan.md). Nothing
 * for the merchant to connect: it's on when the store offers shoppers
 * another currency, which is chosen in Store settings. Shoppers who pick
 * one pay in it by card; the merchant is owed their naira price, less the
 * commission.
 */
export function InternationalPaymentsCard({
  cfg,
  currencies,
  loading,
}: {
  cfg: PaymentIntegrationCard;
  /** The currencies the store offers besides its own. */
  currencies: string[];
  loading: boolean;
}) {
  const on = currencies.length > 0;

  return (
    <FeatureCard>
      <FeatureCardHeader
        icon={
          typeof cfg.icon === "string" ? (
            <AppImage width={24} height={24} src={cfg.icon} alt={cfg.title} />
          ) : (
            cfg.icon
          )
        }
        action={
          <FeatureCardStatus tone={on ? "on" : "off"}>
            {loading ? "Checking…" : on ? "On" : "Off"}
          </FeatureCardStatus>
        }
      />
      <FeatureCardTitle>{cfg.title}</FeatureCardTitle>
      <FeatureCardDescription>{cfg.description}</FeatureCardDescription>

      {on && (
        <p className="mt-3 text-xs text-muted-foreground">
          Shoppers can pay in {currencies.join(", ")}.
        </p>
      )}

      <FeatureCardFooter className="justify-start">
        <Button
          asChild
          type="button"
          size="sm"
          variant={on ? "outline" : "default"}
        >
          <Link href="/settings/stores">
            {on ? "Change currencies" : "Choose currencies"}
          </Link>
        </Button>
      </FeatureCardFooter>
    </FeatureCard>
  );
}
