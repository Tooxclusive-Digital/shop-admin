import Image from "next/image";
import { cn } from "@/lib/utils";
import type { OrderChannel } from "../types/order.type";
import { CHANNEL_OPTIONS_BY_VALUE } from "../config/channel-options";

export function ChannelBadge({
  channel,
  className,
}: {
  channel: OrderChannel;
  className?: string;
}) {
  const option = CHANNEL_OPTIONS_BY_VALUE[channel];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm text-muted-foreground",
        className,
      )}
    >
      {option?.type === "icon" ? (
        <option.Icon className="h-3.5 w-3.5" style={{ color: option.color }} />
      ) : option?.type === "image" ? (
        <Image
          src={option.src}
          alt=""
          width={14}
          height={14}
          className="h-3.5 w-3.5 object-contain"
          unoptimized
        />
      ) : null}
      {option?.label ?? channel}
    </span>
  );
}
