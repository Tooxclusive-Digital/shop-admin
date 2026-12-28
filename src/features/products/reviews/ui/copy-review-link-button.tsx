"use client";

import { toast } from "sonner";
import { PiStar } from "react-icons/pi";
import { useSession } from "next-auth/react";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { usePlugin } from "@/features/settings/plugins/hooks/use-plugins";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { useReviewLink } from "../hooks/use-review-requests";

/**
 * Copies the review link for a finished order or appointment, to send by
 * WhatsApp or text. Reviews from it show as "Verified buyer".
 */
export function CopyReviewLinkButton(
  props: ({ orderId: string } | { appointmentId: string }) & {
    className?: string;
    variant?: "clean" | "outline";
    size?: "sm" | "default";
  },
) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { enabled: reviewsOn } = usePlugin("reviews", session, axios);
  const { hasAccess } = usePlanFeature("productReviews");
  const { permissions } = useAuthPermissions();
  const link = useReviewLink();
  const copied = useDone();

  if (!reviewsOn || !hasAccess || !permissions.includes("reviews.read")) {
    return null;
  }

  const subject =
    "orderId" in props
      ? { orderId: props.orderId }
      : { appointmentId: props.appointmentId };

  const onClick = async () => {
    try {
      const { url } = await link.mutateAsync(subject);
      try {
        await navigator.clipboard.writeText(url);
        copied.show();
      } catch {
        // Some browsers block copying after a network wait: show it.
        toast("Review link", { description: url, duration: 15000 });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <Button
      variant={props.variant ?? "clean"}
      size={props.size ?? "sm"}
      className={props.className}
      onClick={onClick}
      isLoading={link.isPending}
      busyLabel="Copying"
      doneLabel="Copied"
      isDone={copied.isDone}
    >
      <PiStar />
      Review link
    </Button>
  );
}
