/**
 * What SalesCenta owes this merchant for international sales (shoppers who
 * paid SalesCenta on Stripe), from GET /api/wallet. Minor units of the
 * store's currency; amounts are signed (a commission is negative).
 */
export type WalletBalances = {
  /** Waiting out the 14 days after the order is fulfilled. */
  heldMinor: number;
  /** In the next payout. */
  availableMinor: number;
  /** In a payout that hasn't reached the bank yet. */
  inPayoutMinor: number;
  paidMinor: number;
};

export type WalletEntry = {
  id: string;
  kind:
    | "sale"
    | "commission"
    | "refund"
    | "chargeback"
    | "chargeback_reversal"
    | "adjustment";
  amountMinor: number;
  currency: string;
  status: "held" | "available" | "paid";
  availableAt: string | null;
  createdAt: string;
  note: string | null;
  orderId: string | null;
  orderNumber: string | null;
  payoutId: string | null;
};

export type WalletPayout = {
  id: string;
  status: "pending_approval" | "processing" | "success" | "failed";
  currency: string;
  paidOutMinor: number;
  salesMinor: number;
  commissionMinor: number;
  deductionsMinor: number | null;
  itemCount: number;
  createdAt: string;
  paidAt: string | null;
  failureReason: string | null;
};

/** Where SalesCenta's payouts go: the company's payout account. */
export type WalletPayoutAccount = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  /** False when the account has no bank code, so a transfer can't reach it. */
  canReceivePayouts: boolean;
};

export type WalletOverview = {
  /** The range entries and payouts were picked from (UTC days). */
  from: string;
  to: string;
  currency: string;
  balances: WalletBalances;
  entries: WalletEntry[];
  payouts: WalletPayout[];
  payoutAccount: WalletPayoutAccount | null;
};
