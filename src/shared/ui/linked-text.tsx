import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * Plain text with its URLs as links, as a customer's chat app shows them.
 * `short` leaves the https:// off what's read; the link is the same.
 */
export function LinkedText({
  text,
  short = false,
  linkClassName = "text-primary",
}: {
  text: string;
  short?: boolean;
  linkClassName?: string;
}) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (!/^https?:\/\//.test(part)) {
          return <Fragment key={i}>{part}</Fragment>;
        }
        // A full stop or comma after a link ends the sentence, not the link.
        const url = part.replace(/[.,!?;:)]+$/, "");
        return (
          <Fragment key={i}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={cn("underline underline-offset-2", linkClassName)}
            >
              {short ? url.replace(/^https?:\/\//, "") : url}
            </a>
            {part.slice(url.length)}
          </Fragment>
        );
      })}
    </>
  );
}
