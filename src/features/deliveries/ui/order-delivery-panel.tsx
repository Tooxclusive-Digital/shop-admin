"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Loader2, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { useNavContext } from "@/features/admin-nav/hooks/use-nav-context";
import { AppImage } from "@/shared/ui/app-image";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { H3 } from "@/shared/ui/typography";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  getDeliveryStatusLabel,
  getDeliveryStatusVariant,
} from "@/shared/lib/status-variants";
import {
  useDeliveryStep,
  useOrderDelivery,
  useStartDelivery,
} from "../hooks/use-deliveries";
import { confirmedBy, formatWhen } from "../lib/delivery-format";
import { CopyChip } from "./copy-chip";
import {
  AssignDialog,
  CancelDeliveryDialog,
  CodeDialog,
  DeliveredDialog,
  FailDialog,
  NoCodeDialog,
  SendOutDialog,
} from "./delivery-dialogs";

/** Statuses where an order going to an address can still be delivered. */
const STARTABLE = [
  "paid",
  "awaiting_dispatch",
  "fulfilled",
  "dispatched",
  "partially_refunded",
];

/**
 * The order page's delivery: its status, who has it, and how it was
 * handed over. Managers give it to a rider, resend the code or cancel it,
 * and can start one for an older order that has none. They can also run
 * it for a rider who never opens the admin: send it out with them (or
 * with someone without an account), then mark it delivered or not.
 */
export function OrderDeliveryPanel({
  order,
}: {
  order: {
    id: string;
    status: string;
    deliveryMethodType?: string | null;
  };
}) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const { hasAccess } = usePlanFeature("deliveries");
  // The Deliveries plugin, for the company. A store switched off on its
  // own is refused by the backend, with where to turn it on.
  const { data: nav } = useNavContext(session, axios);
  const pluginOff = nav?.plugins?.deliveries === false;
  const manager = permissions.includes("deliveries.manage");
  const forDelivery = order.deliveryMethodType === "shipping";

  const { data: d, isLoading } = useOrderDelivery(
    order.id,
    hasAccess && forDelivery,
    session,
    axios,
  );
  const step = useDeliveryStep(axios);
  const start = useStartDelivery(axios);
  const [open, setOpen] = useState<
    | null
    | "assign"
    | "cancel"
    | "sendout"
    | "delivered"
    | "code"
    | "nocode"
    | "fail"
  >(null);

  if (!hasAccess || !forDelivery || isLoading) return null;

  if (!d) {
    if (!manager || pluginOff || !STARTABLE.includes(order.status)) {
      return null;
    }
    return (
      <div className="space-y-3 rounded-xl border px-5 py-4">
        <H3 className="text-base">Delivery</H3>
        <p className="text-sm text-muted-foreground">
          No rider has been asked to take this order yet.
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={start.isPending}
          onClick={() =>
            start.mutate(order.id, {
              onSuccess: () => toast.success("Riders can take it now"),
              onError: (e) => toast.error(getApiErrorMessage(e)),
            })
          }
        >
          {start.isPending && <Loader2 className="size-4 animate-spin" />}
          Start delivery
        </Button>
      </div>
    );
  }

  const when =
    d.status === "delivered"
      ? { label: "Delivered", at: d.deliveredAt }
      : d.status === "out"
        ? { label: "Went out", at: d.outAt }
        : null;

  return (
    <div className="space-y-3 rounded-xl border px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <H3 className="text-base">Delivery</H3>
          <Badge variant={getDeliveryStatusVariant(d.status)}>
            {getDeliveryStatusLabel(d.status)}
          </Badge>
        </div>
        {(d.can.assign ||
          d.can.resendCode ||
          d.can.cancel ||
          d.can.review ||
          (manager && (d.can.goOut || d.can.finish))) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Delivery actions"
                disabled={step.isPending}
              >
                {step.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <MoreHorizontal className="size-4" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {manager && d.can.goOut && (
                <>
                  <DropdownMenuItem onSelect={() => setOpen("sendout")}>
                    Mark as out for delivery…
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setOpen("delivered")}>
                    Mark as delivered…
                  </DropdownMenuItem>
                </>
              )}
              {manager && d.can.finish && (
                <>
                  <DropdownMenuItem
                    onSelect={() => setOpen(d.hasCode ? "code" : "delivered")}
                  >
                    Mark as delivered…
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setOpen("fail")}>
                    Couldn&apos;t deliver…
                  </DropdownMenuItem>
                </>
              )}
              {d.can.assign && (
                <DropdownMenuItem onSelect={() => setOpen("assign")}>
                  {d.rider ? "Give to someone else" : "Give to a rider"}
                </DropdownMenuItem>
              )}
              {d.can.resendCode && (
                <DropdownMenuItem
                  onSelect={() =>
                    step.mutate(
                      { id: d.id, step: { kind: "resend-code" } },
                      {
                        onSuccess: () =>
                          toast.success("A new code went to the customer"),
                        onError: (e) => toast.error(getApiErrorMessage(e)),
                      },
                    )
                  }
                >
                  Send the code again
                </DropdownMenuItem>
              )}
              {d.can.review && (
                <DropdownMenuItem
                  onSelect={() =>
                    step.mutate(
                      { id: d.id, step: { kind: "review" } },
                      {
                        onSuccess: () => toast.success("Marked as checked"),
                        onError: (e) => toast.error(getApiErrorMessage(e)),
                      },
                    )
                  }
                >
                  Mark as checked
                </DropdownMenuItem>
              )}
              {d.can.cancel && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => setOpen("cancel")}
                  >
                    Cancel delivery
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <dl className="space-y-1.5 text-sm">
        {d.trackingCode && (
          <Row label="Tracking number">
            <CopyChip value={d.trackingCode} label="Tracking number" />
          </Row>
        )}
        {d.courier ? (
          <>
            <Row label="Courier">{d.courier.name ?? "Courier"}</Row>
            {d.courier.ref && (
              <Row label={`${d.courier.name ?? "Their"} number`}>
                <CopyChip
                  value={d.courier.ref}
                  label={`${d.courier.name ?? "Courier"} number`}
                />
              </Row>
            )}
          </>
        ) : (
          <Row label="Rider">{d.rider?.name ?? "Nobody yet"}</Row>
        )}
        {when && <Row label={when.label}>{formatWhen(when.at)}</Row>}
        {d.status === "delivered" && (
          <Row label="Checked by">{confirmedBy(d)}</Row>
        )}
        {d.status === "ready" && d.failedReasonLabel && (
          <Row label="Last try">
            <span className="text-destructive">{d.failedReasonLabel}</span>
          </Row>
        )}
      </dl>

      {d.flagged && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Delivered without the code. Check the photo.
        </p>
      )}

      {d.proofPhotoUrl && (
        <a
          href={d.proofPhotoUrl}
          target="_blank"
          rel="noreferrer"
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-md border"
        >
          <AppImage
            src={d.proofPhotoUrl}
            alt={`Delivery photo, received by ${d.receiverName ?? "the customer"}`}
            fill
            unoptimized
            sizes="360px"
            className="object-cover"
          />
        </a>
      )}

      <Button variant="outline" size="sm" asChild className="w-full">
        <Link href={`/deliveries/${d.id}`}>Open delivery</Link>
      </Button>

      {manager && (
        <>
          <SendOutDialog
            key={`out-${d.id}-${d.rider?.id ?? d.rider?.name ?? "none"}`}
            delivery={d}
            open={open === "sendout"}
            onOpenChange={(o) => setOpen(o ? "sendout" : null)}
          />
          <DeliveredDialog
            delivery={d}
            open={open === "delivered"}
            onOpenChange={(o) => setOpen(o ? "delivered" : null)}
          />
          <CodeDialog
            delivery={d}
            open={open === "code"}
            onOpenChange={(o) => setOpen(o ? "code" : null)}
            onNoCode={() => setOpen("nocode")}
          />
          <NoCodeDialog
            delivery={d}
            open={open === "nocode"}
            onOpenChange={(o) => setOpen(o ? "nocode" : null)}
          />
          <FailDialog
            delivery={d}
            open={open === "fail"}
            onOpenChange={(o) => setOpen(o ? "fail" : null)}
          />
        </>
      )}
      {d.can.assign && (
        <AssignDialog
          key={`${d.id}-${d.rider?.id ?? d.rider?.name ?? "none"}`}
          delivery={d}
          open={open === "assign"}
          onOpenChange={(o) => setOpen(o ? "assign" : null)}
        />
      )}
      {d.can.cancel && (
        <CancelDeliveryDialog
          delivery={d}
          open={open === "cancel"}
          onOpenChange={(o) => setOpen(o ? "cancel" : null)}
        />
      )}
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
