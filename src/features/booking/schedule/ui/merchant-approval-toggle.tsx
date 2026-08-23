"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Switch } from "@/shared/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  useGetMerchantApprovalEnabled,
  useSetMerchantApprovalEnabled,
} from "../hooks/use-merchant-approval-enabled";

export function MerchantApprovalToggle() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: enabled = false, isLoading } = useGetMerchantApprovalEnabled(
    session,
    axios,
  );
  const setEnabled = useSetMerchantApprovalEnabled(session, axios);

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium">Require approval</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="relative">
            <Switch
              checked={enabled}
              disabled={isLoading || setEnabled.isPending}
              onCheckedChange={(checked) => setEnabled.mutate(checked)}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent className="w-72" side="bottom">
          New bookings currently confirm automatically once a slot is
          available. Turn this on to review and accept or decline each
          request yourself before the guest is asked to pay.
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
