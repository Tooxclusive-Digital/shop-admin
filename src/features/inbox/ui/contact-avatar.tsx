import { PiInstagramLogo, PiUser } from "react-icons/pi";
import { cn } from "@/lib/utils";

/** Instagram's mark, in its colour, on the chats that come from there. */
export function InstagramMark({ className }: { className?: string }) {
  return (
    <PiInstagramLogo
      role="img"
      aria-label="Instagram"
      className={cn(
        "size-4 shrink-0 text-[var(--channel-instagram)]",
        className,
      )}
    />
  );
}

const SIZES = {
  sm: { circle: "size-7 text-xs", badge: "", mark: "" },
  md: {
    circle: "size-10 text-[15px]",
    badge: "-bottom-1 -right-1 size-[18px]",
    mark: "size-3.5",
  },
  lg: {
    circle: "size-16 text-[22px]",
    badge: "-bottom-0.5 -right-0.5 size-6",
    mark: "size-5",
  },
};

/**
 * Who a chat is with: their initial, with Instagram's mark on its corner
 * when they write from there. A phone number has no initial, so it gets a
 * person.
 */
export function ContactAvatar({
  name,
  instagram = false,
  size = "md",
  className,
}: {
  name: string;
  instagram?: boolean;
  /** sm beside a message, md in the list and the header, lg on its own. */
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const s = SIZES[size];
  const initial = name.replace("@", "").charAt(0);
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full border border-border bg-background font-semibold text-muted-foreground",
        s.circle,
        className,
      )}
    >
      <span aria-hidden>
        {/[\p{L}\p{N}]/u.test(initial) ? initial.toUpperCase() : <PiUser />}
      </span>
      {instagram && s.badge && (
        <span
          className={cn(
            "absolute flex items-center justify-center rounded-full bg-background",
            s.badge,
          )}
        >
          <InstagramMark className={s.mark} />
        </span>
      )}
    </span>
  );
}
