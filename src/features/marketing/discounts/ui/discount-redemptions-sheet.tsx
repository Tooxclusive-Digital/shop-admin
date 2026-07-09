"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { Badge } from "@/shared/ui/badge";
import Loading from "@/shared/ui/loading";
import { format, parseISO, isValid } from "date-fns";
import { useGetDiscountRedemptions } from "../hooks/use-discounts";
import type { DiscountCode } from "../types/discount.type";

const STATUS_VARIANT: Record<string, "success" | "secondary" | "warning"> = {
  confirmed: "success",
  reserved: "warning",
  released: "secondary",
};

export function DiscountRedemptionsSheet({
  open,
  onClose,
  discount,
}: {
  open: boolean;
  onClose: () => void;
  discount: DiscountCode | null;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: redemptions = [], isLoading } = useGetDiscountRedemptions(
    discount ? { id: discount.id, storeId: discount.storeId } : null,
    session,
    axios
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>
            Usage — <span className="font-mono">{discount?.code}</span>
          </SheetTitle>
        </SheetHeader>

        <div className="px-4 pb-4 space-y-3 overflow-y-auto">
          {isLoading ? (
            <Loading />
          ) : redemptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This code hasn&apos;t been used yet.
            </p>
          ) : (
            redemptions.map((r) => {
              const date = parseISO(r.redeemedAt);
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-md border p-3 text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="font-medium">
                      {isValid(date)
                        ? format(date, "MMM d, yyyy · h:mm a")
                        : r.redeemedAt}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Discount: ₦{Number(r.discountAmount).toLocaleString()}
                    </div>
                  </div>
                  <Badge variant={STATUS_VARIANT[r.status] ?? "secondary"}>
                    {r.status}
                  </Badge>
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
