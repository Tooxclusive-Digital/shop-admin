"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { AppImage } from "@/shared/ui/app-image";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useSetOrderChannel } from "../hooks/use-update-order-customer-shipping";
import {
  CHANNEL_OPTIONS_BY_VALUE,
  MANUAL_ORDER_CHANNEL_OPTIONS,
  type ChannelOption,
} from "../config/channel-options";
import type { Order } from "../types/order.type";

type Props = {
  onClose: () => void;
  order: Pick<Order, "id" | "channel" | "soldAtTill">;
};

/** The choices for this order. A till sale's own channel ('pos') reads
 *  "Walk-in" like a hand-entered walk-in, so it takes that one's place
 *  rather than showing two: picking it puts the sale back on the till. */
function channelChoices(soldAtTill: boolean): ChannelOption[] {
  if (!soldAtTill) return MANUAL_ORDER_CHANNEL_OPTIONS;
  return MANUAL_ORDER_CHANNEL_OPTIONS.map((opt) =>
    opt.value === "manual" ? CHANNEL_OPTIONS_BY_VALUE.pos : opt,
  );
}

const channelIcon = (opt: ChannelOption) =>
  opt.type === "icon" ? (
    <opt.Icon size={15} color={opt.color} />
  ) : (
    <AppImage
      width={15}
      height={15}
      src={opt.src}
      alt=""
      className="h-[15px] w-[15px] object-contain"
    />
  );

/**
 * Where an order entered by hand or rung up at the till was sold, put
 * right after the sale. The same choices as the New order form. Mounted
 * only while open, so it starts from the order as it is now.
 */
export function EditOrderChannelModal({ onClose, order }: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const setChannel = useSetOrderChannel(session, axios);
  const [channel, setValue] = useState(order.channel);
  const [error, setError] = useState<string | null>(null);
  const soldAtTill = !!order.soldAtTill;
  const choices = channelChoices(soldAtTill);

  const saved = useDone();
  const handleSubmit = async () => {
    if (channel === order.channel) {
      onClose();
      return;
    }
    try {
      await setChannel.mutateAsync({ orderId: order.id, channel });
      saved.show(onClose);
    } catch (e) {
      setError((e as Error).message ?? "Failed to update the channel");
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sales channel</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Sold on</Label>
            <Select
              value={channel}
              onValueChange={(v) => {
                setValue(v);
                setError(null);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {choices.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <span className="flex items-center gap-2">
                      {channelIcon(opt)}
                      {opt.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Reports count the order under this channel. Nothing else on the
              order changes
              {soldAtTill ? ", and the till's takings still include it" : ""}.
            </p>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={setChannel.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            isLoading={setChannel.isPending}
            busyLabel="Saving"
            doneLabel="Saved"
            isDone={saved.isDone}
          >
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
