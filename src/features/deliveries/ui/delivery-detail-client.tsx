"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Hash,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  Route,
  ShieldAlert,
  StickyNote,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { PiMopedFront } from "react-icons/pi";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { EDGE } from "@/shared/config/section-edges";
import { AppImage } from "@/shared/ui/app-image";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Fact, FactList } from "@/shared/ui/fact-list";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import Loading from "@/shared/ui/loading";
import { LocationRoute } from "@/shared/ui/location-route";
import { MoreActionsButton } from "@/shared/ui/more-actions-button";
import PageHeader from "@/shared/ui/page-header";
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
  statusBar,
} from "@/shared/lib/status-variants";
import {
  useDelivery,
  useDeliveryStep,
  type DeliveryDetail,
} from "../hooks/use-deliveries";
import {
  confirmedBy,
  formatWhen,
  mapsUrl,
  plural,
} from "../lib/delivery-format";
import {
  AssignDialog,
  CancelDeliveryDialog,
  CodeDialog,
  DeliveredDialog,
  FailDialog,
  NoCodeDialog,
  SendOutDialog,
} from "./delivery-dialogs";
import { CopyChip } from "./copy-chip";

const LIST_HREF = "/deliveries";

const VIA = {
  waiting: { icon: Package, label: "Being packed" },
  ready: { icon: PackageCheck, label: "Ready to go" },
  out: { icon: Truck, label: "On the way", active: true },
  delivered: { icon: CheckCircle2, label: "Delivered" },
  failed: { icon: Ban, label: "Couldn't deliver" },
  cancelled: { icon: Ban, label: "Cancelled" },
} as const;

type Open =
  | null
  | "code"
  | "nocode"
  | "delivered"
  | "sendout"
  | "fail"
  | "assign"
  | "cancel";

/**
 * One delivery, for the rider on their phone: what to take, who to, where,
 * and the one next step at the bottom. Managers get assign, resend and
 * cancel under More actions.
 */
export function DeliveryDetailClient({ id }: { id: string }) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const canReadOrders = permissions.includes("orders.read");
  const canTake = permissions.includes("deliveries.take");
  const { data: d, isLoading } = useDelivery(id, session, axios);
  const step = useDeliveryStep(axios);
  const [open, setOpen] = useState<Open>(null);

  if (isLoading) return <Loading />;
  if (!d) {
    return (
      <EmptyState
        icon={<PiMopedFront />}
        title="Delivery not found"
        description="It may have been cancelled, or it leaves from a location you don't work at."
        primaryAction={{ label: "Back to deliveries", href: LIST_HREF }}
      />
    );
  }

  const run = (
    kind: "claim" | "release" | "out" | "resend-code" | "review",
    done: string,
  ) =>
    step.mutate(
      { id: d.id, step: { kind } },
      {
        onSuccess: (res) => {
          if (
            (kind === "out" || kind === "resend-code") &&
            res.hasCode &&
            !res.codeSent
          ) {
            toast.warning(
              res.codeProblem === "failed"
                ? "The code email didn't go. Send it again from the menu, or take a photo and their name at the door."
                : "The customer has no email, so no code went. Take a photo and their name at the door.",
            );
            return;
          }
          toast.success(done);
        },
        onError: (e) => toast.error(getApiErrorMessage(e)),
      },
    );

  const busy = step.isPending;
  const hasMore =
    d.can.release ||
    d.can.resendCode ||
    d.can.assign ||
    d.can.cancel ||
    d.can.review ||
    canReadOrders;

  return (
    <section className="space-y-6">
      <BackButton href={LIST_HREF} label="Back to deliveries" />

      <PageHeader
        title={`Delivery ${d.orderNumber}`}
        titleAddon={
          <Badge variant={getDeliveryStatusVariant(d.status)}>
            {getDeliveryStatusLabel(d.status)}
          </Badge>
        }
      >
        {hasMore && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <MoreActionsButton busy={busy} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {d.can.assign && (
                <DropdownMenuItem onSelect={() => setOpen("assign")}>
                  {d.rider ? "Give to someone else" : "Give to a rider"}
                </DropdownMenuItem>
              )}
              {d.can.release && (
                <DropdownMenuItem
                  onSelect={() => run("release", "Back in the queue")}
                >
                  Put back in the queue
                </DropdownMenuItem>
              )}
              {d.can.resendCode && (
                <DropdownMenuItem
                  onSelect={() =>
                    run("resend-code", "A new code went to the customer")
                  }
                >
                  Send the code again
                </DropdownMenuItem>
              )}
              {d.can.review && (
                <DropdownMenuItem
                  onSelect={() => run("review", "Marked as checked")}
                >
                  Mark as checked
                </DropdownMenuItem>
              )}
              {canReadOrders && (
                <DropdownMenuItem asChild>
                  <Link href={`/sales/orders/${d.orderId}`}>Open order</Link>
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
      </PageHeader>

      {d.flagged && (
        <div className="flex gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            Delivered without the code. {d.receiverName ?? "Someone"} took it;
            check the photo below, then mark it as checked.
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section
            className={`rounded-lg border border-t-[3px] bg-card ${statusBar(getDeliveryStatusVariant(d.status))}`}
          >
            <LocationRoute
              className="px-4 py-4"
              from={{
                label: "From",
                name: d.locationName ?? "Not set",
              }}
              to={{
                label: "To",
                name: d.area ?? d.customer.name ?? "Customer",
              }}
              via={VIA[d.status] ?? VIA.waiting}
            />
            <FactList stacked className="border-t px-4 py-3">
              <Fact icon={Hash} label="Order">
                {d.orderNumber}
              </Fact>
              <Fact icon={Wallet} label="Payment">
                {d.paid ? (
                  <Badge variant="success">Paid</Badge>
                ) : (
                  <span className="space-y-1">
                    <Badge variant="danger">Not fully paid</Badge>
                    <span className="block text-xs text-muted-foreground">
                      Call the office before handing it over.
                    </span>
                  </span>
                )}
              </Fact>
              {d.courier ? (
                <Fact icon={Truck} label="Courier">
                  {d.courier.name ?? "Courier"}
                  {d.courier.ref && (
                    <span className="mt-1 block">
                      <CopyChip
                        value={d.courier.ref}
                        label={`${d.courier.name ?? "Courier"} number`}
                      />
                    </span>
                  )}
                </Fact>
              ) : (
                <Fact icon={User} label="Rider">
                  {d.rider?.name ?? "Nobody yet"}
                </Fact>
              )}
              {d.trackingCode && (
                <Fact icon={Route} label="Tracking number">
                  <CopyChip value={d.trackingCode} label="Tracking number" />
                </Fact>
              )}
              <Fact icon={CalendarDays} label={timeLabel(d)}>
                {formatWhen(timeOf(d))}
                {d.status === "out" && d.hasCode && !d.codeSentAt && (
                  <span className="block text-xs text-destructive">
                    No code reached the customer
                  </span>
                )}
              </Fact>
              {d.status === "ready" && d.failedReasonLabel && (
                <Fact icon={Ban} label="Last try" wide>
                  <span className="text-destructive">
                    {d.failedReasonLabel}
                  </span>
                  {d.note ? ` · ${d.note}` : ""}
                  {d.failedCount > 1
                    ? ` (${plural(d.failedCount, "try")})`
                    : ""}
                </Fact>
              )}
              {d.status === "delivered" && (
                <Fact icon={CheckCircle2} label="Checked by" wide>
                  {confirmedBy(d)}
                </Fact>
              )}
              {d.status === "cancelled" && d.note && (
                <Fact icon={StickyNote} label="Note" wide>
                  {d.note}
                </Fact>
              )}
            </FactList>
          </section>

          <ItemsList d={d} />

          {d.proofPhotoUrl && (
            <section className="rounded-lg border bg-card">
              <h3 className="border-b px-4 py-3 text-sm font-semibold sm:text-base">
                Photo at delivery
              </h3>
              <div className="p-4">
                <a
                  href={d.proofPhotoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="relative block aspect-[4/3] w-full max-w-sm overflow-hidden rounded-md border"
                >
                  <AppImage
                    src={d.proofPhotoUrl}
                    alt={`Delivery photo, received by ${d.receiverName ?? "the customer"}`}
                    fill
                    unoptimized
                    sizes="384px"
                    className="object-cover"
                  />
                </a>
              </div>
            </section>
          )}

          <History d={d} />
        </div>

        <div className="space-y-6">
          <CustomerCard d={d} />
        </div>
      </div>

      <NextStep
        d={d}
        busy={busy}
        canTake={canTake}
        run={run}
        setOpen={setOpen}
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
      <DeliveredDialog
        delivery={d}
        open={open === "delivered"}
        onOpenChange={(o) => setOpen(o ? "delivered" : null)}
      />
      {d.can.assign && (
        <SendOutDialog
          key={`out-${d.id}-${d.rider?.id ?? d.rider?.name ?? "none"}`}
          delivery={d}
          open={open === "sendout"}
          onOpenChange={(o) => setOpen(o ? "sendout" : null)}
        />
      )}
      <FailDialog
        delivery={d}
        open={open === "fail"}
        onOpenChange={(o) => setOpen(o ? "fail" : null)}
      />
      {d.can.assign && (
        <AssignDialog
          key={`${d.id}-${d.rider?.id ?? d.rider?.name ?? "none"}`}
          delivery={d}
          open={open === "assign"}
          onOpenChange={(o) => setOpen(o ? "assign" : null)}
        />
      )}
      <CancelDeliveryDialog
        delivery={d}
        open={open === "cancel"}
        onOpenChange={(o) => setOpen(o ? "cancel" : null)}
      />
    </section>
  );
}

function timeLabel(d: DeliveryDetail) {
  if (d.status === "delivered") return "Delivered";
  if (d.status === "out") return "Went out";
  if (d.status === "cancelled") return "Cancelled";
  return "Needs delivery since";
}

function timeOf(d: DeliveryDetail) {
  if (d.status === "delivered") return d.deliveredAt;
  if (d.status === "out") return d.outAt;
  if (d.status === "cancelled") return d.updatedAt;
  return d.createdAt;
}

/**
 * The one thing to do next, pinned to the bottom of the screen. A rider:
 * "I'll take it" while it's being packed, "I'm taking it" once it's
 * packed (that claims it too), then "Delivered". The office can send it
 * out with anyone and finish it for them. Once packed, "Mark as
 * delivered" skips going out, for an order already handed over.
 */
function NextStep({
  d,
  busy,
  canTake,
  run,
  setOpen,
}: {
  d: DeliveryDetail;
  busy: boolean;
  canTake: boolean;
  run: (kind: "claim" | "out", done: string) => void;
  setOpen: (o: Open) => void;
}) {
  const spinner = busy ? <Loader2 className="size-4 animate-spin" /> : null;
  const manager = d.can.assign;
  const deliveredNow = (
    <Button
      variant="outline"
      className="flex-1 sm:flex-none"
      disabled={busy}
      onClick={() => setOpen("delivered")}
    >
      <CheckCircle2 className="size-4" />
      Mark as delivered
    </Button>
  );
  const takingIt = (
    <Button
      className="flex-1 sm:flex-none"
      disabled={busy}
      onClick={() =>
        run(
          "out",
          d.hasCode || d.proof === "code"
            ? "On your way. The customer has their code"
            : "On your way",
        )
      }
    >
      {spinner ?? <Truck className="size-4" />}
      I&apos;m taking it
    </Button>
  );

  let content: React.ReactNode = null;
  if (d.status === "waiting" && d.can.claim) {
    content = (
      <Button
        className="flex-1 sm:flex-none"
        disabled={busy}
        onClick={() => run("claim", `${d.orderNumber} is yours`)}
      >
        {spinner ?? <PackageCheck className="size-4" />}
        I&apos;ll take it
      </Button>
    );
  } else if (d.isMine && d.status === "waiting") {
    content = (
      <p className="text-sm text-muted-foreground">
        It&apos;s yours. You can go once it&apos;s packed; we&apos;ll let you
        know.
      </p>
    );
  } else if (d.can.goOut) {
    const free = !d.rider;
    if (d.isMine || (free && !manager)) {
      content = (
        <>
          {takingIt}
          {deliveredNow}
        </>
      );
    } else if (free && canTake) {
      // An officer who rides too: take it, or send someone.
      content = (
        <>
          {takingIt}
          <Button
            variant="outline"
            className="flex-1 sm:flex-none"
            disabled={busy}
            onClick={() => setOpen("sendout")}
          >
            Someone else is taking it
          </Button>
          {deliveredNow}
        </>
      );
    } else {
      content = (
        <>
          <Button
            className="flex-1 sm:flex-none"
            disabled={busy}
            onClick={() => setOpen("sendout")}
          >
            {spinner ?? <Truck className="size-4" />}
            Out for delivery…
          </Button>
          {deliveredNow}
        </>
      );
    }
  } else if (d.can.finish) {
    content = (
      <>
        <Button
          className="flex-1 sm:flex-none"
          disabled={busy}
          onClick={() => setOpen(d.hasCode ? "code" : "delivered")}
        >
          <CheckCircle2 className="size-4" />
          Delivered
        </Button>
        <Button
          variant="outline"
          className="flex-1 sm:flex-none"
          disabled={busy}
          onClick={() => setOpen("fail")}
        >
          Couldn&apos;t deliver
        </Button>
      </>
    );
  }

  if (!content) return null;
  // Three buttons wrap on a phone rather than squeezing.
  return <FormActionBar contentClassName="flex-wrap">{content}</FormActionBar>;
}

function ItemsList({ d }: { d: DeliveryDetail }) {
  const units = d.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-semibold sm:text-base">
          Items{" "}
          <span className="text-muted-foreground">({d.items.length})</span>
        </h3>
        <span className="text-sm text-muted-foreground tabular-nums">
          {plural(units, "unit")}
        </span>
      </div>
      {d.items.length === 0 ? (
        <div className="p-4 text-sm text-muted-foreground">No items.</div>
      ) : (
        <ul className="divide-y">
          {d.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-4 py-3">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-md border bg-muted">
                {item.imageUrl ? (
                  <AppImage
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                ) : (
                  <Package className="absolute inset-0 m-auto size-5 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium wrap-break-word">
                  {item.name}
                </div>
                {(item.detail || item.sku) && (
                  <div className="text-xs text-muted-foreground wrap-break-word">
                    {[item.detail, item.sku && `SKU: ${item.sku}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                )}
              </div>
              <div className="shrink-0 text-sm font-semibold tabular-nums">
                × {item.quantity}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Who and where: tap to call, tap for the map. */
function CustomerCard({ d }: { d: DeliveryDetail }) {
  const map = mapsUrl(d.address.oneLine);
  return (
    <section className={`rounded-lg border bg-card ${EDGE.delivery}`}>
      <h3 className="border-b px-4 py-3 text-sm font-semibold sm:text-base">
        Deliver to
      </h3>
      <div className="space-y-3 px-4 py-3 text-sm">
        <div className="flex items-start gap-2.5">
          <User className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span className="font-medium">{d.customer.name ?? "—"}</span>
        </div>
        {d.customer.phone && (
          <a
            href={`tel:${d.customer.phone.replace(/\s+/g, "")}`}
            className="flex items-start gap-2.5 text-primary hover:underline"
          >
            <Phone className="mt-0.5 size-4 shrink-0" />
            {d.customer.phone}
          </a>
        )}
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            {[d.address.line1, d.address.line2].filter(Boolean).map((l) => (
              <div key={l} className="wrap-break-word">
                {l}
              </div>
            ))}
            <div>
              {[d.address.city, d.address.state].filter(Boolean).join(", ") ||
                "No address"}
            </div>
            {map && (
              <a
                href={map}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-primary hover:underline"
              >
                Open in Maps
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function History({ d }: { d: DeliveryDetail }) {
  if (!d.history.length) return null;
  return (
    <section className="rounded-lg border bg-card">
      <h3 className="border-b px-4 py-3 text-sm font-semibold sm:text-base">
        History
      </h3>
      <ol className="divide-y">
        {d.history.map((h) => (
          <li key={h.id} className="px-4 py-2.5 text-sm">
            <div>{h.message}</div>
            <div className="text-xs text-muted-foreground">
              {[h.actorName, formatWhen(h.createdAt)]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
