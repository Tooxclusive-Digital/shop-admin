"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Wallet } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { LocalPayouts } from "@/features/billing/payouts/ui/local-payouts";
import { useGetWallet } from "../hooks/use-wallet";
import { RANGE_LABEL, rangeFor, type RangeDays } from "../config/wallet-range";
import { PayoutAccountCard } from "./payout-account-card";
import { WalletPanel } from "./wallet-panel";

/**
 * One place for money on its way to the merchant's bank:
 * - Local: card and bank-transfer sales Paystack pays out, usually the
 *   next business day.
 * - International: sales shoppers paid SalesCenta in their own currency,
 *   paid out by SalesCenta on Mondays after a 14-day hold.
 * Both pay into the same payout account, shown beside each tab's figures.
 * The date range in the header applies to both tabs.
 */
export function WalletClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [rangeDays, setRangeDays] = useState<RangeDays>("90");
  const range = useMemo(() => rangeFor(rangeDays), [rangeDays]);
  const rangeLabel = RANGE_LABEL[rangeDays];
  const {
    data: wallet,
    isLoading,
    error,
    refetch,
  } = useGetWallet(range, session, axios);

  const accountCard = (
    <PayoutAccountCard account={wallet?.payoutAccount} loading={isLoading} />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wallet"
        description="Money from your sales, until it's paid into your bank."
        tooltip="Local: Paystack pays your share of card and bank-transfer payments into your payout account, usually the next business day. International: when a shopper abroad pays in their own currency, SalesCenta takes the payment and pays you your price, less the 1% commission, on the Monday after a 14-day hold."
      >
        <Select
          value={rangeDays}
          onValueChange={(v) => setRangeDays(v as RangeDays)}
        >
          <SelectTrigger className="w-40" aria-label="Date range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {(Object.keys(RANGE_LABEL) as RangeDays[]).map((value) => (
              <SelectItem key={value} value={value}>
                {RANGE_LABEL[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      <Tabs defaultValue="local" className="space-y-6">
        <TabsList className="flex justify-start">
          <TabsTrigger value="local">Local</TabsTrigger>
          <TabsTrigger value="international">International</TabsTrigger>
        </TabsList>

        <TabsContent value="local">
          <LocalPayouts
            accountCard={accountCard}
            range={range}
            rangeLabel={rangeLabel}
          />
        </TabsContent>

        <TabsContent value="international">
          {isLoading ? (
            <Loading />
          ) : error || !wallet ? (
            <EmptyState
              icon={<Wallet />}
              title="Couldn't load your international sales"
              description={getApiErrorMessage(error)}
              primaryAction={{ label: "Try again", onClick: () => refetch() }}
            />
          ) : (
            <WalletPanel
              wallet={wallet}
              accountCard={accountCard}
              rangeLabel={rangeLabel}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
