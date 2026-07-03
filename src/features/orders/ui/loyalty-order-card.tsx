/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { FormModal } from "@/shared/ui/form-modal";
import { Gift } from "lucide-react";
import { formatMoneyNGN } from "@/shared/utils/format-to-naira";
import {
  useGetCustomerBalance,
  useRedeemLoyaltyPoints,
} from "@/features/loyalty/hooks/use-loyalty";

type Props = {
  orderId: string;
  customerId: string;
  currency?: string;
};

export function LoyaltyOrderCard({ orderId, customerId, currency }: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: balance, isLoading } = useGetCustomerBalance(
    customerId,
    session,
    axios,
  );
  const { mutate: redeem, isPending } = useRedeemLoyaltyPoints(axios);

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

  if (isLoading) return null;
  if (!balance || balance.points === 0) return null;

  return (
    <>
      <div className="p-4 space-y-3 border rounded-lg">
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
                ≈ {formatMoneyNGN(balance.valueMajor, currency ?? "NGN")}{" "}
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
                ({formatMoneyNGN(balance.valueMajor, currency ?? "NGN")})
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
                = {formatMoneyNGN(discountMajor, currency ?? "NGN")} discount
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
