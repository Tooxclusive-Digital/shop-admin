import type {
  DealSource,
  LostReason,
  OnHoldReason,
  StageTrigger,
  StageType,
} from "../types/pipeline.type";

/**
 * What moves a deal into a stage by itself, read after "Moves here
 * when". Forward only, and only deals whose quote was started from them.
 */
export const TRIGGER_LABELS: Record<StageTrigger, string> = {
  quote_sent: "Quote is sent",
  quote_converted: "Quote becomes an order",
  deposit_paid: "First payment comes in",
  invoice_paid: "Invoice is paid in full",
  order_fulfilled: "Order is fulfilled",
};

export const SOURCE_LABELS: Record<DealSource, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  walk_in: "Walk-in",
  referral: "Referral",
  returning: "Returning",
  website: "Website",
  exhibition: "Exhibition",
  other: "Other",
};

/** In the order the quick-add offers them: the common ones first. */
export const QUICK_SOURCES: DealSource[] = [
  "whatsapp",
  "instagram",
  "walk_in",
  "referral",
  "returning",
  "other",
];

/** Why a deal is on hold, and the follow-up each suggests (days). */
export const ON_HOLD_REASONS: {
  value: OnHoldReason;
  label: string;
  days: number;
}[] = [
  { value: "price", label: "Price is the problem", days: 3 },
  { value: "approval", label: "Waiting on someone else to approve", days: 3 },
  { value: "sample", label: "Trying a sample", days: 7 },
  { value: "not_ready", label: "Not ready yet", days: 30 },
  { value: "has_stock", label: "Still has stock", days: 30 },
  { value: "other", label: "Something else", days: 7 },
];

export const LOST_REASONS: { value: LostReason; label: string }[] = [
  { value: "price", label: "Price" },
  { value: "competitor", label: "Went with a competitor" },
  { value: "no_budget", label: "No budget" },
  { value: "no_response", label: "Stopped replying" },
  { value: "bought_elsewhere", label: "Bought elsewhere" },
  { value: "deadline", label: "Deadline too tight" },
  { value: "cancelled", label: "Project cancelled" },
  { value: "other", label: "Something else" },
];

export const onHoldLabel = (r: OnHoldReason | null | undefined) =>
  ON_HOLD_REASONS.find((x) => x.value === r)?.label ?? null;

export const lostLabel = (r: LostReason | null | undefined) =>
  LOST_REASONS.find((x) => x.value === r)?.label ?? null;

export const STAGE_TYPE_LABELS: Record<StageType, string> = {
  open: "Open",
  on_hold: "On hold",
  won: "Won",
  lost: "Lost",
};
