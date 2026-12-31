import {
  formatShortDay,
  lagosDayOf,
} from "@/features/pipeline/utils/follow-up-dates";
import type { RuleKey, WaitingItem } from "../types/automations.type";
import { ago, forDays } from "../utils/dates";

/** Under a name on the list: what it's about and how long it's been. */
export function itemMeta(rule: RuleKey, item: WaitingItem): string {
  const parts = [item.item];
  switch (rule) {
    case "reply":
      parts.push(`asked ${ago(item.since)}`);
      break;
    case "quote":
      parts.push(
        item.step === "second"
          ? "second reminder"
          : `waiting ${forDays(item.since)}`,
      );
      break;
    case "quiet":
      parts.push(`nothing for ${forDays(item.since)}`);
      break;
    case "invoice":
      parts.push(`${forDays(item.since)} late`);
      break;
    case "orders":
      parts.push(`paid ${ago(item.since)}`);
      break;
    case "after":
      parts.push(`delivered ${formatShortDay(lagosDayOf(item.since))}`);
      break;
  }
  if (item.failed) parts.push("the email didn’t go");
  else if (!item.channel && rule !== "quiet" && rule !== "orders") {
    parts.push("no phone or email");
  }
  return parts.filter(Boolean).join(", ");
}

/** What a finished row says. */
export function finishedWord(rule: RuleKey, skipped: boolean): string {
  if (rule === "quiet") return skipped ? "Kept open" : "Closed";
  if (skipped) return rule === "orders" ? "Left for today" : "Skipped";
  return rule === "orders" ? "Marked" : "Sent";
}
