"use client";

import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import type { ApiErrorDetails } from "@/shared/lib/get-api-error-details";

/**
 * Shared upgrade prompt for any API call blocked by a structured
 * QUOTA_LIMIT or PLAN_LIMIT error — previously both only ever surfaced as
 * a plain error toast (the backend's ResponseInterceptor discarded every
 * field but message/code, and nothing on the frontend read .code even
 * after that got fixed). One component, one place to open it from any
 * mutation's onError, so a merchant hitting a limit sees a real path to
 * fix it instead of a dead-end error string.
 */
export function UpgradePromptDialog({
  details,
  onOpenChange,
}: {
  details: ApiErrorDetails | null;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();

  const isLimitError =
    details?.code === "QUOTA_LIMIT" || details?.code === "PLAN_LIMIT";

  return (
    <AlertDialog open={isLimitError} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {details?.code === "QUOTA_LIMIT" ? "Limit reached" : "Upgrade required"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {details?.message}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not now</AlertDialogCancel>
          <AlertDialogAction onClick={() => router.push("/billing/plans")}>
            View plans
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
