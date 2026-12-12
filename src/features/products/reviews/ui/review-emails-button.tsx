"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PiEnvelopeSimple } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import {
  useReviewSettings,
  useSetReviewEmails,
} from "../hooks/use-review-requests";

/**
 * The Reviews page's one setting: whether customers are emailed a link
 * to review what they bought. Reviews from that link are the verified
 * ones; anything sent from the storefront's own form waits for approval.
 */
export function ReviewEmailsButton() {
  const [open, setOpen] = useState(false);
  const { data } = useReviewSettings();
  const setEmails = useSetReviewEmails();
  const { permissions } = useAuthPermissions();
  const canChange = permissions.includes("reviews.moderate");

  if (!data) return null;
  const on = data.requestEmails;

  return (
    <>
      <Button variant="clean" size="sm" onClick={() => setOpen(true)}>
        <PiEnvelopeSimple />
        Review emails: {on ? "On" : "Off"}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[95%] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Review emails</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Label htmlFor="review-emails">
                  Ask customers for a review
                </Label>
                <p className="text-xs text-muted-foreground">
                  Two days after an order reaches the customer, or a day after
                  an appointment, we email them a link to review what they
                  bought. Each email uses 4 credits.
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

            <ul className="space-y-1.5 text-xs text-muted-foreground">
              <li>
                Reviews from the link are marked{" "}
                <span className="font-medium text-foreground">
                  Verified buyer
                </span>{" "}
                and go live straight away.
              </li>
              <li>
                Reviews written on your site without a link wait under Pending
                until you approve them.
              </li>
              <li>
                Only orders and appointments from when you turn this on are
                emailed. You can also copy a review link from a fulfilled order
                or a completed appointment.
              </li>
            </ul>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
