"use client";

import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  COURIERS,
  FAILED_REASONS,
  uploadProofPhoto,
  useDeliveryRiders,
  useDeliveryStep,
  useTypedCouriers,
  type CourierKey,
  type DeliveryDetail,
  type FailedReason,
} from "../hooks/use-deliveries";

type DialogProps = {
  delivery: DeliveryDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Delivered: the rider types the 4 digits the customer gives them. A
 * customer without the code goes to the photo and name instead.
 */
export function CodeDialog({
  delivery,
  open,
  onOpenChange,
  onNoCode,
}: DialogProps & { onNoCode: () => void }) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const locked = delivery.codeTriesLeft <= 0;
  // No code reached the customer (no email, or the send failed).
  const noneSent = !delivery.codeSentAt;
  const name = delivery.customer.name?.split(" ")[0] ?? "the customer";

  const submit = (value = code) => {
    if (value.length !== 4 || step.isPending) return;
    setError(null);
    step.mutate(
      { id: delivery.id, step: { kind: "deliver", code: value } },
      {
        onSuccess: () => {
          toast.success(`${delivery.orderNumber} delivered`);
          onOpenChange(false);
        },
        onError: (e) => {
          setError(getApiErrorMessage(e));
          setCode("");
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setCode("");
          setError(null);
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Customer&apos;s code</DialogTitle>
          <DialogDescription>
            {noneSent
              ? `No code reached ${name}. Send it again from More actions, or take a photo and their name instead.`
              : `Ask ${name} for the 4-digit code we emailed them.`}
          </DialogDescription>
        </DialogHeader>

        {noneSent ? null : locked ? (
          <p className="text-sm text-destructive">
            Too many wrong codes. Use the photo and their name instead.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-3 py-2">
            <InputOTP
              maxLength={4}
              value={code}
              onChange={(v) => {
                const digits = v.replace(/\D/g, "");
                setCode(digits);
                if (digits.length === 4) submit(digits);
              }}
              inputMode="numeric"
              autoFocus
              disabled={step.isPending}
            >
              <InputOTPGroup>
                {[0, 1, 2, 3].map((i) => (
                  <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {error && (
              <p className="text-center text-sm text-destructive">{error}</p>
            )}
          </div>
        )}

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {!locked && !noneSent && (
            <Button
              onClick={() => submit()}
              disabled={code.length !== 4 || step.isPending}
              className="w-full"
            >
              {step.isPending && <Loader2 className="size-4 animate-spin" />}
              Confirm delivered
            </Button>
          )}
          <Button
            variant={locked || noneSent ? "default" : "ghost"}
            className="w-full"
            onClick={() => {
              onOpenChange(false);
              onNoCode();
            }}
          >
            Customer doesn&apos;t have the code
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Delivered without the code: a photo of the parcel at the door and who
 * took it. A manager is asked to check it.
 */
export function NoCodeDialog({ delivery, open, onOpenChange }: DialogProps) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [uploading, setUploading] = useState(false);
  const busy = uploading || step.isPending;

  const reset = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setName("");
  };

  const submit = async () => {
    if (!file || !name.trim() || busy) return;
    try {
      setUploading(true);
      const photoKey = await uploadProofPhoto(axios, delivery.id, file);
      setUploading(false);
      await step.mutateAsync({
        id: delivery.id,
        step: {
          kind: "deliver-without-code",
          receiverName: name.trim(),
          photoKey,
        },
      });
      toast.success(`${delivery.orderNumber} delivered`);
      reset();
      onOpenChange(false);
    } catch (e) {
      setUploading(false);
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delivered without the code</DialogTitle>
          <DialogDescription>
            Take a photo of the order with the person receiving it, and add
            their name. A manager will check it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <ProofPhotoPicker
            preview={preview}
            label="Take a photo"
            onPick={(f) => {
              if (preview) URL.revokeObjectURL(preview);
              setFile(f);
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
          />
          <div className="space-y-1.5">
            <Label htmlFor="receiver-name">Who took it</Label>
            <Input
              id="receiver-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Their name, e.g. Musa at the gate"
              maxLength={120}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            className="w-full"
            onClick={submit}
            disabled={!file || !name.trim() || busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {uploading ? "Uploading photo…" : "Confirm delivered"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The camera button: a photo of the order at the door, with a preview. */
function ProofPhotoPicker({
  preview,
  label,
  onPick,
}: {
  preview: string | null;
  label: string;
  onPick: (file: File | null) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          onPick(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className={cn(
          "flex w-full items-center justify-center overflow-hidden rounded-lg border border-dashed text-sm text-muted-foreground",
          preview ? "h-48" : "h-28",
        )}
      >
        {preview ? (
          <span className="relative block h-full w-full">
            <AppImage
              src={preview}
              alt="The photo you took"
              fill
              unoptimized
              sizes="384px"
              className="object-cover"
            />
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Camera className="size-4" />
            {label}
          </span>
        )}
      </button>
    </>
  );
}

/**
 * Delivered, when there's no code (the store confirms by tap or photo).
 * A tap store asks only for the confirm, with a photo and name if the
 * rider likes; a photo store needs the photo. A courier's is the office's
 * word.
 *
 * Also straight from packed, for an order already handed over without
 * going out. At a store using codes none was sent, so it needs the photo
 * and who took it, and a manager checks it.
 */
export function DeliveredDialog({ delivery, open, onOpenChange }: DialogProps) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [uploading, setUploading] = useState(false);
  const fromPacked = delivery.status === "ready";
  const courier = !!delivery.courier;
  const needsPhoto = !courier && delivery.proof !== "tap";
  const needsName = fromPacked && !courier && delivery.proof === "code";
  const busy = uploading || step.isPending;
  const missing = (needsPhoto && !file) || (needsName && !name.trim());
  const customer = delivery.customer.name?.split(" ")[0] ?? "the customer";

  const reset = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setName("");
  };

  const submit = async () => {
    if (missing || busy) return;
    try {
      let photoKey: string | undefined;
      if (file) {
        setUploading(true);
        photoKey = await uploadProofPhoto(axios, delivery.id, file);
        setUploading(false);
      }
      await step.mutateAsync({
        id: delivery.id,
        step: {
          kind: "delivered",
          photoKey,
          receiverName: name.trim() || undefined,
        },
      });
      toast.success(`${delivery.orderNumber} delivered`);
      reset();
      onOpenChange(false);
    } catch (e) {
      setUploading(false);
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {fromPacked ? "Already delivered?" : "Delivered?"}
          </DialogTitle>
          <DialogDescription>
            {needsName
              ? "It didn't go out, so no code went to the customer. Take a photo of the order with the person receiving it, and add their name. A manager will check it."
              : needsPhoto
                ? `${fromPacked ? "It didn't go out first. " : ""}Take a photo of the order with the person receiving it.`
                : `${fromPacked ? "It didn't go out first. " : ""}Confirm ${customer} has their order.`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <ProofPhotoPicker
            preview={preview}
            label={needsPhoto ? "Take a photo" : "Add a photo (optional)"}
            onPick={(f) => {
              if (preview) URL.revokeObjectURL(preview);
              setFile(f);
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
          />
          <div className="space-y-1.5">
            <Label htmlFor="delivered-receiver">
              {needsName ? "Who took it" : "Who took it (optional)"}
            </Label>
            <Input
              id="delivered-receiver"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Musa at the gate"
              maxLength={120}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            className="w-full"
            onClick={submit}
            disabled={missing || busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {uploading ? "Uploading photo…" : "Confirm delivered"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The rider picker's option for someone without an account. */
const NAMED = "__named";
/** The rider picker's option for a courier (GIG, Fez, a bus park). */
const COURIER = "__courier";

type CourierDraft = { courier: CourierKey | ""; name: string; ref: string };

const courierDraftOf = (d: DeliveryDetail): CourierDraft =>
  d.courier
    ? {
        courier: d.courier.key,
        name: d.courier.key === "other" ? (d.courier.name ?? "") : "",
        ref: d.courier.ref ?? "",
      }
    : { courier: "", name: "", ref: "" };

const courierReady = (c: CourierDraft) =>
  !!c.courier && (c.courier !== "other" || !!c.name.trim());

const sameCourier = (a: CourierDraft, b: CourierDraft) =>
  a.courier === b.courier &&
  a.name.trim() === b.name.trim() &&
  a.ref.trim() === b.ref.trim();

/** What the API takes for a courier. */
const courierBody = (c: CourierDraft) => ({
  courier: c.courier as CourierKey,
  courierName: c.courier === "other" ? c.name.trim() : null,
  courierRef: c.ref.trim() || null,
});

const courierLabelOf = (c: CourierDraft) =>
  c.courier === "other"
    ? c.name.trim()
    : (COURIERS.find((x) => x.value === c.courier)?.label ?? "the courier");

/**
 * Which courier, a name for Other (with names typed before to pick
 * again), and the courier's own number. No code with a courier: the
 * office marks it delivered, and the customer can say "I've got it".
 */
function CourierFields({
  id,
  value,
  onChange,
}: {
  id: string;
  value: CourierDraft;
  onChange: (next: CourierDraft) => void;
}) {
  const axios = useAxiosAuth();
  const other = value.courier === "other";
  const { data: typed = [] } = useTypedCouriers(other, axios);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-courier`}>Courier</Label>
        <NativeSelect
          id={`${id}-courier`}
          value={value.courier}
          onChange={(e) =>
            onChange({ ...value, courier: e.target.value as CourierKey })
          }
        >
          <NativeSelectOption value="" disabled>
            Choose a courier
          </NativeSelectOption>
          {COURIERS.map((c) => (
            <NativeSelectOption key={c.value} value={c.value}>
              {c.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {other && (
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-courier-name`}>Courier&apos;s name</Label>
          <Input
            id={`${id}-courier-name`}
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder="e.g. GUO Transport"
            maxLength={80}
            autoFocus
          />
          {typed.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {typed.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange({ ...value, name: n })}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs hover:bg-muted",
                    value.name.trim() === n && "border-primary text-primary",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {value.courier && (
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-courier-ref`}>
            Their tracking number (optional)
          </Label>
          <Input
            id={`${id}-courier-ref`}
            value={value.ref}
            onChange={(e) => onChange({ ...value, ref: e.target.value })}
            placeholder="From their receipt or waybill"
            maxLength={80}
          />
          <p className="text-xs text-muted-foreground">
            The customer sees it on their tracking page.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * The office sends a delivery out: with one of its riders, or with
 * someone who has no account (an okada or dispatch rider), by name.
 */
export function SendOutDialog({ delivery, open, onOpenChange }: DialogProps) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const { data: riders = [], isLoading } = useDeliveryRiders(
    delivery.id,
    open,
    axios,
  );
  const held = delivery.rider;
  const [choice, setChoice] = useState<string>(
    delivery.courier ? COURIER : held ? (held.id ?? NAMED) : "",
  );
  const [name, setName] = useState(
    held && !held.id && !delivery.courier ? (held.name ?? "") : "",
  );
  const [courier, setCourier] = useState(() => courierDraftOf(delivery));
  const named = choice === NAMED;
  const byCourier = choice === COURIER;
  const ready = byCourier
    ? courierReady(courier)
    : named
      ? !!name.trim()
      : !!choice;

  const submit = () => {
    if (!ready) return;
    const riderName = named ? name.trim() : null;
    const who = byCourier
      ? courierLabelOf(courier)
      : named
        ? riderName
        : (riders.find((r) => r.id === choice)?.name ??
          held?.name ??
          "the rider");
    step.mutate(
      {
        id: delivery.id,
        step: byCourier
          ? { kind: "out", ...courierBody(courier) }
          : named
            ? { kind: "out", riderName }
            : { kind: "out", riderId: choice },
      },
      {
        onSuccess: (res) => {
          if (byCourier) {
            toast.success(`Sent with ${who}`);
          } else if (res.proof === "code" && !res.codeSent) {
            toast.warning(
              `Out with ${who}, but no code reached the customer. They'll need a photo and the receiver's name at the door.`,
            );
          } else {
            toast.success(`Out for delivery with ${who}`);
          }
          onOpenChange(false);
        },
        onError: (e) => toast.error(getApiErrorMessage(e)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Out for delivery</DialogTitle>
          <DialogDescription>Who&apos;s taking it?</DialogDescription>
        </DialogHeader>
        <NativeSelect
          aria-label="Who's taking it"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          disabled={isLoading}
        >
          <NativeSelectOption value="" disabled>
            Choose a rider
          </NativeSelectOption>
          {riders.map((r) => (
            <NativeSelectOption key={r.id} value={r.id}>
              {r.name ?? "Unnamed"}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={NAMED}>
            Someone without an account
          </NativeSelectOption>
          <NativeSelectOption value={COURIER}>A courier</NativeSelectOption>
        </NativeSelect>
        {byCourier && (
          <CourierFields id="send-out" value={courier} onChange={setCourier} />
        )}
        {named && (
          <div className="space-y-1.5">
            <Label htmlFor="send-out-name">Their name</Label>
            <Input
              id="send-out-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Musa (dispatch rider)"
              maxLength={80}
              autoFocus
            />
          </div>
        )}
        <DialogFooter>
          <Button
            className="w-full"
            onClick={submit}
            disabled={!ready || step.isPending}
          >
            {step.isPending && <Loader2 className="size-4 animate-spin" />}
            Send out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Couldn't deliver: why, and it goes back in the queue. */
export function FailDialog({ delivery, open, onOpenChange }: DialogProps) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const [reason, setReason] = useState<FailedReason | "">("");
  const [note, setNote] = useState("");
  const needsNote = reason === "other" && !note.trim();

  const submit = () => {
    if (!reason || needsNote) return;
    step.mutate(
      {
        id: delivery.id,
        step: { kind: "fail", reason, note: note.trim() || undefined },
      },
      {
        onSuccess: () => {
          toast.success("Back in the queue");
          setReason("");
          setNote("");
          onOpenChange(false);
        },
        onError: (e) => toast.error(getApiErrorMessage(e)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Couldn&apos;t deliver</DialogTitle>
          <DialogDescription>
            It goes back in the queue and your manager is told. Bring the order
            back.
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={reason}
          onValueChange={(v) => setReason(v as FailedReason)}
          className="gap-2"
        >
          {FAILED_REASONS.map((r) => (
            <Label
              key={r.value}
              htmlFor={`fail-${r.value}`}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
                reason === r.value && "border-primary ring-1 ring-primary/30",
              )}
            >
              <RadioGroupItem value={r.value} id={`fail-${r.value}`} />
              {r.label}
            </Label>
          ))}
        </RadioGroup>

        <div className="space-y-1.5">
          <Label htmlFor="fail-note">
            What happened{reason === "other" ? "" : " (optional)"}
          </Label>
          <Textarea
            id="fail-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={500}
          />
        </div>

        <DialogFooter>
          <Button
            className="w-full"
            onClick={submit}
            disabled={!reason || needsNote || step.isPending}
          >
            {step.isPending && <Loader2 className="size-4 animate-spin" />}
            Put back in the queue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A manager gives the delivery to a rider, or takes it off them. */
export function AssignDialog({ delivery, open, onOpenChange }: DialogProps) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const { data: riders = [], isLoading } = useDeliveryRiders(
    delivery.id,
    open,
    axios,
  );
  const held = delivery.rider;
  const initial = delivery.courier ? COURIER : held ? (held.id ?? NAMED) : "";
  const [riderId, setRiderId] = useState<string>(initial);
  const [name, setName] = useState(
    held && !held.id && !delivery.courier ? (held.name ?? "") : "",
  );
  const [courier, setCourier] = useState(() => courierDraftOf(delivery));
  const named = riderId === NAMED;
  const byCourier = riderId === COURIER;
  const unchanged =
    riderId === initial &&
    (byCourier
      ? sameCourier(courier, courierDraftOf(delivery))
      : !named || name.trim() === (held?.name ?? ""));
  const incomplete =
    (named && !name.trim()) || (byCourier && !courierReady(courier));

  const submit = () => {
    if (incomplete) return;
    step.mutate(
      {
        id: delivery.id,
        step: byCourier
          ? { kind: "assign", riderId: null, ...courierBody(courier) }
          : named
            ? { kind: "assign", riderId: null, riderName: name.trim() }
            : { kind: "assign", riderId: riderId || null },
      },
      {
        onSuccess: () => {
          toast.success(riderId ? "Delivery given" : "Back in the queue");
          onOpenChange(false);
        },
        onError: (e) => toast.error(getApiErrorMessage(e)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {delivery.rider ? "Give to someone else" : "Give to a rider"}
          </DialogTitle>
          <DialogDescription>
            Logistics Officers at {delivery.locationName ?? "this location"}.
            They get a notification and an email.
          </DialogDescription>
        </DialogHeader>
        <NativeSelect
          aria-label="Rider"
          value={riderId}
          onChange={(e) => setRiderId(e.target.value)}
          disabled={isLoading}
        >
          <NativeSelectOption value="" disabled={delivery.status === "out"}>
            Nobody: back in the queue
          </NativeSelectOption>
          {riders.map((r) => (
            <NativeSelectOption key={r.id} value={r.id}>
              {r.name ?? "Unnamed"}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={NAMED}>
            Someone without an account
          </NativeSelectOption>
          <NativeSelectOption value={COURIER}>A courier</NativeSelectOption>
        </NativeSelect>
        {byCourier && (
          <CourierFields id="assign" value={courier} onChange={setCourier} />
        )}
        {named && (
          <div className="space-y-1.5">
            <Label htmlFor="assign-name">Their name</Label>
            <Input
              id="assign-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Musa (dispatch rider)"
              maxLength={80}
              autoFocus
            />
          </div>
        )}
        {!isLoading && riders.length === 0 && !named && !byCourier && (
          <p className="text-sm text-muted-foreground">
            No Logistics Officer works here yet. Give someone that role and this
            location in Users &amp; access, or choose someone without an account
            or a courier.
          </p>
        )}
        <DialogFooter>
          <Button
            className="w-full"
            onClick={submit}
            disabled={step.isPending || unchanged || incomplete}
          >
            {step.isPending && <Loader2 className="size-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A manager calls the delivery off. The order itself is left alone. */
export function CancelDeliveryDialog({
  delivery,
  open,
  onOpenChange,
}: DialogProps) {
  const axios = useAxiosAuth();
  const step = useDeliveryStep(axios);
  const [note, setNote] = useState("");

  const submit = () => {
    step.mutate(
      {
        id: delivery.id,
        step: { kind: "cancel", note: note.trim() || undefined },
      },
      {
        onSuccess: () => {
          toast.success("Delivery cancelled");
          setNote("");
          onOpenChange(false);
        },
        onError: (e) => toast.error(getApiErrorMessage(e)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Cancel this delivery?</DialogTitle>
          <DialogDescription>
            {delivery.status === "out"
              ? delivery.courier
                ? `${delivery.courier.name ?? "The courier"} has it now. Get it back from them. `
                : `${delivery.rider?.name ?? "The rider"} has it now and will be told to bring it back. `
              : ""}
            The order stays as it is.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="cancel-note">Why (optional)</Label>
          <Textarea
            id="cancel-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={500}
          />
        </div>
        <DialogFooter>
          <Button
            variant="destructive"
            className="w-full"
            onClick={submit}
            disabled={step.isPending}
          >
            {step.isPending && <Loader2 className="size-4 animate-spin" />}
            Cancel delivery
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
