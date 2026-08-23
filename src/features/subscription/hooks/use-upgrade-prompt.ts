import { useState } from "react";
import { getApiErrorDetails } from "@/shared/lib/get-api-error-details";

/**
 * Pairs with <UpgradePromptDialog>. A mutation's onError calls
 * handleError(err) — if the error is a QUOTA_LIMIT/PLAN_LIMIT, the dialog
 * opens; otherwise it returns the details so the caller can fall back to
 * its normal toast/getApiErrorMessage handling.
 */
export function useUpgradePrompt() {
  const [details, setDetails] = useState<ReturnType<
    typeof getApiErrorDetails
  > | null>(null);

  const handleError = (err: unknown) => {
    const parsed = getApiErrorDetails(err);
    if (parsed?.code === "QUOTA_LIMIT" || parsed?.code === "PLAN_LIMIT") {
      setDetails(parsed);
      return true;
    }
    return false;
  };

  return {
    details,
    onOpenChange: (open: boolean) => {
      if (!open) setDetails(null);
    },
    handleError,
  };
}
