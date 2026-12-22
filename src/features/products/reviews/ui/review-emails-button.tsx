"use client";

import Link from "next/link";
import { toast } from "sonner";
import { PiEnvelopeSimple } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { EMAIL_CREDIT_COST } from "@/features/marketing/credits/types/credits.types";
import {
  useReviewSettings,
  useSetReviewEmails,
} from "../hooks/use-review-requests";

/**
 * On the Reviews page: whether review emails are on, linking to the
 * setting on the Reviews plugin's page, where plugin settings live.
 */
export function ReviewEmailsButton() {
  const { data } = useReviewSettings();
  if (!data) return null;
  return (
    <Button variant="clean" size="sm" asChild>
      <Link href="/plugins/reviews#settings">
        <PiEnvelopeSimple />
        Review emails: {data.requestEmails ? "On" : "Off"}
      </Link>
    </Button>
  );
}

/**
 * The Reviews plugin's setting: whether customers are emailed a link to
 * review what they bought. Reviews from that link are the verified
 * ones; anything sent from the website's own form waits for approval.
 */
export function ReviewEmailsSetting() {
  const { data } = useReviewSettings();
  const setEmails = useSetReviewEmails();
  const { permissions } = useAuthPermissions();
  const canChange = permissions.includes("reviews.moderate");

  if (!data) return null;
  const on = data.requestEmails;

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Label htmlFor="review-emails">Ask customers for a review</Label>
          <p className="max-w-prose text-[13px] leading-5 text-muted-foreground">
            Two days after an order reaches the customer, or a day after an
            appointment, we email them a link to review what they bought. Each
            email uses {EMAIL_CREDIT_COST} credits. Only orders and appointments
            from when you turn this on, at stores where Reviews is on, are
            emailed.
          </p>
        </div>
        <Switch
          id="review-emails"
          checked={on}
          disabled={!canChange || setEmails.isPending}
          onCheckedChange={(checked) =>
            setEmails.mutate(!!checked, {
              onSuccess: () =>
                toast.success(
                  checked ? "Review emails on" : "Review emails off",
                ),
              onError: (err) => toast.error(getApiErrorMessage(err)),
            })
          }
        />
      </div>
    </div>
  );
}
