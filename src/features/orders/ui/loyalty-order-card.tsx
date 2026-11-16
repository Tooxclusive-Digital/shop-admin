/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { EDGE } from "@/shared/config/section-edges";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { FormModal } from "@/shared/ui/form-modal";
import { Gift } from "lucide-react";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useGetCustomerBalance,
  useGetLoyaltySettings,
  useRedeemLoyaltyPoints,
} from "@/features/loyalty/hooks/use-loyalty";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";

type Props = {
  orderId: string;
  customerId: string;
  currency?: string;
};

export function LoyaltyOrderCard({ orderId, customerId, currency }: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { hasAccess: hasLoyaltyPlan } = usePlanFeature("loyaltyProgram");
  const { data: loyaltySettings, isLoading: settingsLoading } =
    useGetLoyaltySettings(session, axios);
  // Settings row may not exist yet for a company that's never opened the
  // loyalty page — treat "no row" as not-active rather than defaulting to
  // the schema's `enabled: true` default, so an unconfigured program
  // doesn't silently start offering redemptions on order screens.
  const isProgramActive = !!loyaltySettings?.enabled;
  const hasLoyalty = hasLoyaltyPlan && isProgramActive;

  const { data: balance, isLoading } = useGetCustomerBalance(
    hasLoyalty ? customerId : null,
    session,
    axios,
  );
  const { mutate: redeem, isPending } = useRedeemLoyaltyPoints(axios);
  const { money } = useFormatMoney();

  const [open, setOpen] = useState(false);
  const [points, setPoints] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pointsNum = parseInt(points, 10) || 0;
  // pointValueEach is already in major units (valueMajor / points)
  const discountMajor = balance
    ? (pointsNum * balance.valueMajor) / Math.max(balance.points, 1)
    : 0;

  const handleOpen = () => {
    setPoints("");
    setError(null);
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!pointsNum || pointsNum <= 0) {
      setError("Enter a valid number of points");
      return;
    }
    if (balance && pointsNum > balance.points) {
      setError(`Customer only has ${balance.points} points`);
      return;
    }
    setError(null);
    redeem(
      { customerId, orderId, points: pointsNum },
      {
        onSuccess: () => setOpen(false),
        onError: (e: any) => setError(e.message ?? "Failed to apply discount"),
      },
    );
  };

  if (settingsLoading) return null;
  if (!hasLoyalty) return null;
  if (isLoading) return null;
  if (!balance || balance.points === 0) return null;

  return (
    <>
      <div className={`p-4 space-y-3 border rounded-lg ${EDGE.money}`}>
        <div className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Gift size={14} className="text-primary" />
            Loyalty points
          </CardTitle>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-primary">
                {balance.points.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">
                ≈ {money(balance.valueMajor, currency)}{" "}
                available
              </p>
            </div>
            <Button size="sm" onClick={handleOpen}>
              Apply discount
            </Button>
          </div>
        </div>
      </div>

      <FormModal
        open={open}
        title="Apply loyalty discount"
        submitLabel="Apply"
        onClose={() => setOpen(false)}
        onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
        isSubmitting={isPending}
      >
        <div className="space-y-4">
          <div className="px-4 py-3 border rounded-lg bg-primary/5 border-primary/20">
            <p className="text-sm text-muted-foreground">Available balance</p>
            <p className="text-lg font-bold text-primary">
              {balance.points.toLocaleString()} pts
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({money(balance.valueMajor, currency)})
              </span>
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Points to redeem</Label>
            <Input
              type="number"
              min={1}
              max={balance.points}
              value={points}
              onChange={(e) => {
                setPoints(e.target.value);
                setError(null);
              }}
              placeholder={`1 – ${balance.points}`}
            />
            {pointsNum > 0 && (
              <p className="text-xs text-muted-foreground">
                = {money(discountMajor, currency)} discount
                applied to order
              </p>
            )}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </FormModal>
    </>
  );
}
