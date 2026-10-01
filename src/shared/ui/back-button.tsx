"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type BackButtonProps = {
  href?: string;
  label?: string;
  className?: string;
};

/**
 * The "back to the list" link above a detail or form page: a small round
 * arrow chip and the label. Hover darkens the label and nudges the arrow
 * left. It used to turn the label bold on hover, which made the text
 * jump as it widened.
 */
export function BackButton({
  href,
  label = "Back",
  className,
}: BackButtonProps) {
  const router = useRouter();

  const linkClassName = cn(
    "group mb-4 inline-flex items-center gap-2 rounded-full pr-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    className,
  );

  const inner = (
    <>
      <span className="flex size-7 items-center justify-center rounded-full border bg-card shadow-xs transition-[transform,border-color] group-hover:-translate-x-0.5 group-hover:border-foreground/20">
        <ArrowLeft className="size-3.5" aria-hidden />
      </span>
      {label}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={linkClassName}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className={cn(linkClassName, "cursor-pointer")}
    >
      {inner}
    </button>
  );
}
