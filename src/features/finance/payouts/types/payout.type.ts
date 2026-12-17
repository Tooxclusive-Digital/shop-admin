export type Payout = {
  id: number;
  status: string;
  currency: string;
  settlementDate: string | null;
  salesMinor: number | null;
  feesMinor: number | null;
  paidOutMinor: number | null;
  deductionsMinor: number | null;
};

export type PayoutTransaction = {
  reference: string;
  paidAt: string | null;
  channel: string | null;
  amountMinor: number | null;
  paystackFeeMinor: number | null;
  platformFeeMinor: number | null;
  merchantMinor: number | null;
  orderId: string | null;
  orderNumber: string | null;
};

export type PayoutsUnavailable = {
  available: false;
  reason: "own_keys" | "not_connected";
};

export type PayoutList =
  | PayoutsUnavailable
  | { available: true; from: string; to: string; payouts: Payout[] };

export type PayoutDetail =
  | PayoutsUnavailable
  | { available: true; payout: Payout; transactions: PayoutTransaction[] };

export type PendingPayout =
  | PayoutsUnavailable
  | {
      available: true;
      currency: string;
      totalMinor: number;
      transactions: PayoutTransaction[];
    };
