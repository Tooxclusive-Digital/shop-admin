"use client";

import { Landmark } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import type { PayoutsUnavailable } from "../types/payout.type";

export function PayoutsUnavailableState({
  reason,
}: {
  reason: PayoutsUnavailable["reason"];
}) {
  if (reason === "own_keys") {
    return (
      <EmptyState
        icon={<Landmark />}
        title="Your payouts are in Paystack"
        description="Your store takes payments with your own Paystack account, so Paystack shows your payouts in your Paystack dashboard."
        primaryAction={{
          label: "Open Paystack dashboard",
          href: "https://dashboard.paystack.com",
        }}
      />
    );
  }

  return (
    <EmptyState
      icon={<Landmark />}
      title="No payout account yet"
      description="Add the bank account Paystack should pay you into. Your payouts will show here once your first one is made."
      primaryAction={{
        label: "Set up payouts",
        href: "/settings/payment-methods",
      }}
    />
  );
}
