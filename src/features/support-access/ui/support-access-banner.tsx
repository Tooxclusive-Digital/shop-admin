"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  useActiveSupportAccess,
  useRevokeSupportAccess,
} from "../hooks/use-support-access";

/**
 * Shown while a support session is running in this merchant's account.
 *
 * Not optional, and not dismissible: someone else is working in here, and
 * the difference between a support tool and a backdoor is whether the
 * account holder can see it happening and stop it. The End access button
 * is the same revoke the merchant has in settings, put where they will
 * actually find it.
 */
export function SupportAccessBanner() {
  const { data: active } = useActiveSupportAccess();
  const revoke = useRevokeSupportAccess();
  const [ending, setEnding] = useState(false);

  if (!active) return null;

  const handleRevoke = async () => {
    setEnding(true);
    try {
      await revoke.mutateAsync(active.id);
      toast.success("Support access ended.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't end access.",
      );
    } finally {
      setEnding(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-amber-700"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="text-sm font-medium text-amber-900">
            SalesCenta support is working in your store
          </p>
          {/* The reason the merchant approved, shown back to them — so a
              session that has drifted from what was agreed is visible. */}
          <p className="mt-0.5 text-sm text-amber-800">{active.reason}</p>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleRevoke}
        disabled={ending}
        className="shrink-0 border-amber-300 bg-white hover:bg-amber-100"
      >
        {ending ? "Ending…" : "End access"}
      </Button>
    </div>
  );
}
