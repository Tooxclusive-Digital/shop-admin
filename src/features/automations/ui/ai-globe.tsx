import { cn } from "@/lib/utils";

/** SalesCenta AI, as a globe of dots with light turning around it. */
export function AiGlobe({
  size,
  still,
  arrival,
}: {
  size: number;
  still: boolean;
  /** Changes each time something reaches it, for the ripple; null for none. */
  arrival: number | null;
}) {
  return (
    <div
      aria-hidden
      className={cn("automations-globe", still && "is-still")}
      style={{ width: size, height: size }}
    >
      <i className="halo" />
      <div className="dots">
        <i />
      </div>
      {arrival !== null && <i key={arrival} className="ripple" />}
    </div>
  );
}
