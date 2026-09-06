"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Switch } from "@/shared/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  useGetChargeTaxEnabled,
  useSetChargeTaxEnabled,
} from "../hooks/use-charge-tax-enabled";

export function ChargeTaxToggle({
  /** No default rate means there is nothing for this to apply, so the
   *  switch is held off rather than silently doing nothing when on. */
  hasDefaultTax,
  canManage = true,
}: {
  hasDefaultTax: boolean;
  canManage?: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: enabled = false, isLoading } = useGetChargeTaxEnabled(
    session,
    axios,
  );
  const setEnabled = useSetChargeTaxEnabled(session, axios);

  const disabled =
    isLoading || setEnabled.isPending || !hasDefaultTax || !canManage;

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium">Charge tax online</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="relative">
            <Switch
              checked={enabled && hasDefaultTax}
              disabled={disabled}
              aria-label="Charge tax on storefront orders"
              onCheckedChange={(checked) => setEnabled.mutate(checked)}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent className="w-72" side="bottom">
          {!hasDefaultTax
            ? "Mark a tax rate as default first — that is the rate storefront orders would be charged at."
            : !canManage
              ? "You do not have permission to change tax settings."
              : "Storefront orders are currently not taxed. Turn this on to apply your default rate at checkout. Invoices, quotes and the till are unaffected — they already use their own tax settings."}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
