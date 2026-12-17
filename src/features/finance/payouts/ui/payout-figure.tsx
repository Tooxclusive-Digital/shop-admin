// One summary figure on the payouts page: a row on phones (label left,
// amount right), a column from sm up.
export function PayoutFigure({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-start sm:justify-start sm:gap-1">
      <div className="min-w-0 sm:contents">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xs text-muted-foreground sm:order-last">{note}</p>
      </div>
      <p className="shrink-0 text-base font-semibold tabular-nums sm:text-xl">
        {value}
      </p>
    </div>
  );
}
