// Small original line-art illustrations for the analytics empty states —
// deliberately distinct from the Open Doodles set used elsewhere, since
// these sit inside compact 2-column cards rather than full-page states.

export function NoPageViewsIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="30"
        y="16"
        width="70"
        height="88"
        rx="8"
        className="stroke-muted-foreground/30"
        strokeWidth="2.5"
      />
      <path
        d="M44 38h42M44 54h42M44 70h26"
        className="stroke-muted-foreground/25"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle
        cx="112"
        cy="82"
        r="20"
        className="stroke-primary/70"
        strokeWidth="3"
        fill="none"
      />
      <path
        d="M126.5 96.5 138 108"
        className="stroke-primary/70"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function NoFunnelDataIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 24h96l-30 38v28l-36 14V62L32 24z"
        className="stroke-muted-foreground/30"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle
        cx="118"
        cy="30"
        r="4"
        className="fill-primary/60"
      />
      <circle
        cx="128"
        cy="46"
        r="3"
        className="fill-primary/40"
      />
      <circle
        cx="106"
        cy="18"
        r="3"
        className="fill-primary/40"
      />
      <path
        d="M20 96q10-8 20 0t20 0t20 0t20 0t20 0"
        className="stroke-muted-foreground/20"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
