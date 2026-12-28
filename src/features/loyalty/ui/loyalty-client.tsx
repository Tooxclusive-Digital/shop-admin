"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { personTone } from "@/shared/utils/person-tone";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Switch } from "@/shared/ui/switch";
import { Badge } from "@/shared/ui/badge";
import { Separator } from "@/shared/ui/separator";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Gift, Trophy, TrendingUp } from "lucide-react";
import { useFormatMoney } from "@/shared/utils/format-money";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import {
  useGetLoyaltySettings,
  useGetTopCustomers,
  useUpsertLoyaltySettings,
} from "../hooks/use-loyalty";
import type { TopCustomer } from "../types/loyalty.types";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useCustomerPermissions } from "@/features/customers/hooks/use-customer-permissions";

function initials(first: string | null, last: string | null) {
  return [first?.[0], last?.[0]].filter(Boolean).join("").toUpperCase() || "?";
}

function TopCustomerRow({
  customer,
  rank,
}: {
  customer: TopCustomer;
  rank: number;
}) {
  const name =
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    "Guest";
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="w-5 text-xs text-muted-foreground text-right shrink-0">
        {rank}
      </span>
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
          personTone(name),
        )}
      >
        <span className="text-xs font-bold">
          {initials(customer.firstName, customer.lastName)}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{name}</p>
        {customer.email ? (
          <p className="text-xs text-muted-foreground truncate">
            {customer.email}
          </p>
        ) : null}
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-primary">
          {customer.points.toLocaleString()} pts
        </p>
        <p className="text-xs text-muted-foreground">
          {customer.lifetimeEarned.toLocaleString()} lifetime
        </p>
      </div>
    </div>
  );
}

function SettingsForm() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: settings, isLoading } = useGetLoyaltySettings(session, axios);
  const { mutate: save, isPending } = useUpsertLoyaltySettings(axios);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);
  const { money } = useFormatMoney();

  const [earnRate, setEarnRate] = useState<string>("");
  const [earnAmount, setEarnAmount] = useState<string>("");
  const [pointValue, setPointValue] = useState<string>("");
  const [minPoints, setMinPoints] = useState<string>("");
  const [editing, setEditing] = useState(false);

  const startEdit = () => {
    setEarnRate(String(settings?.earnRate ?? 1));
    setEarnAmount(String(settings?.earnAmount ?? 100));
    setPointValue(String((settings?.pointValueMinor ?? 1000) / 100));
    setMinPoints(String(settings?.minRedemptionPoints ?? 50));
    setEditing(true);
  };

  const saved = useDone();
  const handleSave = () => {
    save(
      {
        earnRate: Number(earnRate),
        earnAmount: Number(earnAmount),
        pointValueMinor: Math.round(Number(pointValue) * 100),
        minRedemptionPoints: Number(minPoints),
      },
      { onSuccess: () => saved.show(() => setEditing(false)) },
    );
  };

  if (isLoading)
    return <div className="h-24 animate-pulse bg-muted rounded-lg" />;

  return (
    <div className="space-y-4">
      {/* Enable / Disable */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Programme status</p>
          <p className="text-xs text-muted-foreground">
            Points are {settings?.enabled ? "actively being" : "not"} awarded on
            paid orders
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={getActiveInactiveVariant(!!settings?.enabled)}>
            {settings?.enabled ? "Active" : "Paused"}
          </Badge>
          <Switch
            checked={settings?.enabled ?? false}
            onCheckedChange={(val) => save({ enabled: val })}
            disabled={isPending}
          />
        </div>
      </div>

      <Separator />

      {/* Rates */}
      {editing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Points earned</Label>
              <Input
                type="number"
                min={1}
                value={earnRate}
                onChange={(e) => setEarnRate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Points per unit</p>
            </div>
            <div className="space-y-1.5">
              <Label>Per amount spent (₦)</Label>
              <Input
                type="number"
                min={1}
                value={earnAmount}
                onChange={(e) => setEarnAmount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                e.g. 100 = earn {earnRate} pt per ₦100
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Point value (₦)</Label>
              <Input
                type="number"
                min={0.01}
                step={0.01}
                value={pointValue}
                onChange={(e) => setPointValue(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                1 pt = ₦{pointValue || "0"}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Min points to redeem</Label>
              <Input
                type="number"
                min={1}
                value={minPoints}
                onChange={(e) => setMinPoints(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={handleSave}
              isLoading={isPending}
              busyLabel="Saving"
              doneLabel="Saved"
              isDone={saved.isDone}
            >
              Save rates
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Earn rate</p>
              <p className="font-medium">
                {settings?.earnRate ?? 1} pt per ₦{settings?.earnAmount ?? 100}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">
                Point value
              </p>
              <p className="font-medium">
                1 pt = {money((settings?.pointValueMinor ?? 1000) / 100)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">
                Min redemption
              </p>
              <p className="font-medium">
                {settings?.minRedemptionPoints ?? 50} pts
              </p>
            </div>
          </div>
          {canUpdate && (
            <Button size="sm" variant="outline" onClick={startEdit}>
              Edit rates
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function LoyaltyClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: topCustomers = [], isLoading } = useGetTopCustomers(
    session,
    axios,
  );

  return (
    <>
      <PageHeader title="Loyalty Program" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
        {/* Settings */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Gift size={16} className="text-primary" />
                Programme settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SettingsForm />
            </CardContent>
          </Card>

          {/* How it works */}
          <Card className="bg-muted/30">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-start gap-3">
                <TrendingUp
                  size={16}
                  className="text-primary mt-0.5 shrink-0"
                />
                <div className="space-y-4 text-sm flex-1">
                  <p className="font-medium">How it works</p>

                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <span className="w-5 h-5 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <div>
                        <p className="font-medium text-foreground">
                          Customer makes a purchase
                        </p>
                        <p className="text-muted-foreground mt-0.5">
                          When an order is marked paid, points are automatically
                          credited to the linked customer. With an earn rate of{" "}
                          <em>1 pt per ₦100</em>, a ₦5,000 order earns the
                          customer 50 points — no action needed from you.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <span className="w-5 h-5 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <div>
                        <p className="font-medium text-foreground">
                          Customer wants to redeem
                        </p>
                        <p className="text-muted-foreground mt-0.5">
                          When recording a payment, search for the customer to
                          see their current point balance. If they have enough
                          points (above the minimum you set), you can apply a
                          loyalty discount before completing the payment.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <span className="w-5 h-5 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <div>
                        <p className="font-medium text-foreground">
                          Points are converted to a discount
                        </p>
                        <p className="text-muted-foreground mt-0.5">
                          Enter how many points to redeem. Each point is worth
                          the <em>point value</em> you set — for example, 100
                          pts at ₦10/pt = ₦1,000 off the order. Points are
                          deducted instantly and the discount is logged against
                          the order.
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground border-t pt-3">
                    This is a <strong>company-wide</strong> programme — a
                    customer&apos;s points balance is the same across all your
                    stores and locations. Points only accrue when a customer is
                    linked to an order at the time of payment.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top customers */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy size={16} className="text-primary" />
              Top customers
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="h-10 animate-pulse bg-muted rounded-lg"
                  />
                ))}
              </div>
            ) : topCustomers.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Gift size={28} className="mx-auto mb-2 opacity-40" />
                <p className="text-sm">No points earned yet</p>
                <p className="text-xs mt-1">
                  Points appear here as orders are paid
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {topCustomers.map((c, i) => (
                  <TopCustomerRow
                    key={c.customerId}
                    customer={c}
                    rank={i + 1}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
