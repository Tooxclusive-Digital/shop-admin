import type { IconType } from "react-icons";
import {
  PiChatsCircle,
  PiFileText,
  PiHandshake,
  PiInvoice,
  PiPackage,
  PiShoppingCart,
  PiStack,
} from "react-icons/pi";
import type { RuleConfig, RuleKey, RuleMode } from "../types/automations.type";

/** What the automations watch, top to bottom on the board. */
export type SourceKey =
  | "enquiry"
  | "quote"
  | "deal"
  | "invoice"
  | "order"
  | "cart"
  | "stock";

export const SOURCES: { key: SourceKey; name: string; Icon: IconType }[] = [
  { key: "enquiry", name: "Enquiries", Icon: PiChatsCircle },
  { key: "quote", name: "Quotes", Icon: PiFileText },
  { key: "deal", name: "Deals", Icon: PiHandshake },
  { key: "invoice", name: "Invoices", Icon: PiInvoice },
  { key: "order", name: "Orders", Icon: PiPackage },
  { key: "cart", name: "Carts", Icon: PiShoppingCart },
  { key: "stock", name: "Stock", Icon: PiStack },
];

/** Which automations each one feeds. */
export const FEEDS: Record<SourceKey, RuleKey[]> = {
  enquiry: ["reply", "deals"],
  quote: ["quote", "deals"],
  deal: ["quiet", "weekly", "deals"],
  invoice: ["invoice"],
  order: ["orders", "after", "review"],
  cart: ["cart"],
  stock: ["stock"],
};

/** Where the light starts for something an automation did. */
export function sourceOf(rule: RuleKey, event?: string): SourceKey {
  if (rule === "deals") return event === "owner" ? "enquiry" : "deal";
  const from = SOURCES.find((s) => FEEDS[s.key].includes(rule));
  return from?.key ?? "deal";
}

/** The order the automations sit in on the board. */
export const RULE_ORDER: RuleKey[] = [
  "reply",
  "deals",
  "quote",
  "quiet",
  "weekly",
  "invoice",
  "orders",
  "after",
  "review",
  "cart",
  "stock",
];

/** The ones that work on deals, so each is somebody's; the rest are the
 *  shop's, and nobody's in particular. */
export const DEAL_RULES: RuleKey[] = [
  "reply",
  "deals",
  "quote",
  "quiet",
  "weekly",
  "after",
];

type Value = string | number;
export type FieldStep = "when" | "does";
export type RuleField = {
  key: string;
  /** Which part of the settings it belongs to. */
  step: FieldStep;
  label: string;
  options: { value: Value; label: string }[];
};

const days = (...values: number[]) =>
  values.map((v) => ({ value: v, label: v === 1 ? "1 day" : `${v} days` }));

const inDays = (v: unknown) => (v === 1 ? "1 day" : `${v} days`);

const WAITS: Record<string, string> = {
  hour: "1 hour",
  "4_hours": "4 hours",
  day: "1 day",
};

const SEND = "Read it and press send";

export type RuleCopy = {
  name: string;
  fields: RuleField[];
  /** What happens, in three lines that follow the settings. */
  tell: (
    c: RuleConfig,
    mode: RuleMode,
    people: string[],
  ) => { when: string; does: string; you: string | null };
  note?: string;
};

/** "Ada", "Ada or Tobi", "Ada, Ngozi or Tobi". */
export function listed(names: string[], word: "and" | "or") {
  if (names.length < 2) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} ${word} ${names[names.length - 1]}`;
}

export const RULE_COPY: Record<RuleKey, RuleCopy> = {
  deals: {
    name: "Keep deals up to date",
    fields: [
      {
        key: "tick",
        step: "does",
        label: "Tick off a follow-up after",
        options: [
          { value: "contact", label: "A call or message is logged" },
          { value: "never", label: "Never" },
        ],
      },
    ],
    tell: (c, _mode, people) => {
      const ticks = c.tick !== "never";
      const gives = people.length
        ? `Gives new deals to ${listed(people, "or")}${
            people.length > 1 ? " in turn" : ""
          }, moves`
        : "Moves";
      return {
        when: "An enquiry comes in, or a call, quote or payment is recorded",
        does: `${gives} deals to the right stage${
          ticks ? " and ticks off the follow-up" : ""
        }`,
        you: ticks ? null : "Tick off follow-ups yourself",
      };
    },
  },
  reply: {
    name: "Answer enquiries",
    fields: [
      {
        key: "wait",
        step: "when",
        label: "If nobody has answered after",
        options: Object.entries(WAITS).map(([value, label]) => ({
          value,
          label,
        })),
      },
      {
        key: "by",
        step: "does",
        label: "Reply by",
        options: [
          { value: "whatsapp", label: "WhatsApp" },
          { value: "email", label: "Email" },
        ],
      },
    ],
    tell: (c, mode) => {
      const alone = mode === "auto" && c.by === "email";
      return {
        when: `Nobody has answered an enquiry after ${WAITS[String(c.wait)]}`,
        does: alone ? "Emails the first reply" : "Writes the first reply",
        you: alone ? "Send a WhatsApp if there’s no email address" : SEND,
      };
    },
    note: "A WhatsApp always waits for someone to press send. Only emails can go by themselves.",
  },
  quote: {
    name: "Chase quotes",
    fields: [
      {
        key: "first",
        step: "when",
        label: "First reminder after",
        options: days(2, 3, 5),
      },
      {
        key: "old",
        step: "when",
        label: "Leave alone quotes older than",
        options: days(30, 60, 90),
      },
      {
        key: "second",
        step: "does",
        label: "Second reminder after",
        options: [...days(7, 10, 14), { value: 0, label: "Don’t send one" }],
      },
      {
        key: "noEmail",
        step: "does",
        label: "If there’s no email address",
        options: [
          { value: "whatsapp", label: "Write a WhatsApp for the owner" },
          { value: "skip", label: "Skip the customer" },
        ],
      },
    ],
    tell: (c, mode) => ({
      when: `A quote has no answer after ${inDays(c.first)}`,
      does:
        (mode === "auto" ? "Emails the customer" : "Writes a reminder") +
        (c.second === 0
          ? ", once"
          : `, then once more after ${inDays(c.second)}`),
      you:
        mode !== "auto"
          ? SEND
          : c.noEmail === "skip"
            ? null
            : "Send a WhatsApp if there’s no email address",
    }),
    note: "Stops when the quote is accepted, the deal moves, or someone logs a call or message.",
  },
  quiet: {
    name: "Close quiet deals",
    fields: [
      {
        key: "wait",
        step: "when",
        label: "Nothing logged for",
        options: days(14, 30, 60),
      },
    ],
    tell: (c, mode) => ({
      when: `Nothing is logged on a deal for ${inDays(c.wait)}`,
      does:
        mode === "auto"
          ? "Closes it as Lost"
          : "Asks the owner whether to close it",
      you: mode === "auto" ? null : "Choose close or keep open",
    }),
    note: "A closed deal can be reopened at any time.",
  },
  weekly: {
    name: "Weekly summary",
    fields: [
      {
        key: "day",
        step: "when",
        label: "Send it on",
        options: [
          { value: "monday", label: "Monday" },
          { value: "friday", label: "Friday" },
        ],
      },
      {
        key: "to",
        step: "does",
        label: "Send it to",
        options: [
          { value: "managers", label: "Owners and managers" },
          { value: "owners", label: "Owners only" },
        ],
      },
    ],
    tell: (c) => ({
      when: `Every ${c.day === "friday" ? "Friday" : "Monday"}`,
      does: `Emails ${
        c.to === "owners" ? "owners" : "owners and managers"
      } what was won, went quiet or was left waiting`,
      you: null,
    }),
  },
  invoice: {
    name: "Overdue invoices",
    fields: [
      {
        key: "wait",
        step: "when",
        label: "Remind the customer when it’s late by",
        options: days(1, 3, 7),
      },
    ],
    tell: (c, mode) => ({
      when: `An invoice is ${inDays(c.wait)} late`,
      does:
        mode === "auto"
          ? "Emails a payment reminder"
          : "Writes a payment reminder",
      you:
        mode === "auto" ? "Send a WhatsApp if there’s no email address" : SEND,
    }),
    note: "Stops as soon as the invoice is paid.",
  },
  orders: {
    name: "Unsent orders",
    fields: [
      {
        key: "wait",
        step: "when",
        label: "List an order after",
        options: days(1, 2, 3),
      },
      {
        key: "old",
        step: "when",
        label: "Leave alone orders older than",
        options: days(30, 60, 90),
      },
    ],
    tell: (c) => ({
      when: `A paid order hasn’t gone out after ${inDays(c.wait)}`,
      does: "Puts it on your list",
      you: "Tick the ones that have gone",
    }),
    note: "This one always asks, because marking an order as sent takes the items out of stock.",
  },
  after: {
    name: "Thank customers",
    fields: [
      {
        key: "thanks",
        step: "when",
        label: "Thank them after",
        options: days(7, 14, 21),
      },
      {
        key: "check",
        step: "does",
        label: "Check in after",
        options: days(30, 60, 90),
      },
    ],
    tell: (c, mode) => ({
      when: `A sale was delivered ${inDays(c.thanks)} ago`,
      does:
        mode === "auto"
          ? `Emails a thank-you, then checks in after ${inDays(c.check)}`
          : `Writes a thank-you, then a check-in after ${inDays(c.check)}`,
      you:
        mode === "auto" ? "Send a WhatsApp if there’s no email address" : SEND,
    }),
  },
  review: {
    name: "Review requests",
    fields: [],
    tell: () => ({
      when: "An order arrived a few days ago",
      does: "Emails the customer to ask for a review",
      you: null,
    }),
    note: "This is the same switch as on the Reviews plugin, so it changes all your stores.",
  },
  cart: {
    name: "Abandoned carts",
    fields: [],
    tell: () => ({
      when: "A customer leaves a cart",
      does: "Emails them a link back to it",
      you: null,
    }),
    note: "This is the same switch as on the Abandoned carts plugin, so it changes all your stores.",
  },
  stock: {
    name: "Low stock",
    fields: [
      {
        key: "wait",
        step: "when",
        label: "When there’s less than",
        options: days(7, 14, 30),
      },
    ],
    tell: (c) => ({
      when: `A top seller has under ${inDays(c.wait)} of stock left`,
      does: "Writes the order for your supplier",
      you: "Check the numbers and send it",
    }),
    note: "Worked out from how fast each product has sold in the last 30 days.",
  },
};

const of = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** What's waiting: on the board, and at the top of its list. */
export function waitingLine(rule: RuleKey, n: number): string {
  switch (rule) {
    case "reply":
      return `${of(n, "enquiry", "enquiries")} to answer`;
    case "quote":
      return `${of(n, "quote", "quotes")} to chase`;
    case "quiet":
      return n === 1 ? "1 deal has gone quiet" : `${n} deals have gone quiet`;
    case "invoice":
      return `${n} late ${n === 1 ? "invoice" : "invoices"}`;
    case "orders":
      return n === 1
        ? "1 paid order isn’t marked as sent"
        : `${n} paid orders aren’t marked as sent`;
    case "after":
      return `${of(n, "customer", "customers")} to thank`;
    case "stock":
      return "Top sellers are running out";
    default:
      return `${n} waiting`;
  }
}

/** The same, short enough for a "Next:" button. */
export function waitingShort(rule: RuleKey, n: number): string {
  switch (rule) {
    case "reply":
      return of(n, "enquiry", "enquiries");
    case "quote":
      return of(n, "quote", "quotes");
    case "quiet":
      return of(n, "quiet deal", "quiet deals");
    case "invoice":
      return of(n, "late invoice", "late invoices");
    case "orders":
      return of(n, "order", "orders");
    case "after":
      return `${of(n, "customer", "customers")} to thank`;
    case "stock":
      return "low stock";
    default:
      return `${n} waiting`;
  }
}

/** The light finding something for a person, on the board. */
export function foundLine(rule: RuleKey, n: number): string {
  switch (rule) {
    case "reply":
      return `Found ${of(n, "enquiry", "enquiries")} nobody has answered`;
    case "quote":
      return `Found ${of(n, "quote", "quotes")} with no answer`;
    case "quiet":
      return `Found ${of(n, "deal", "deals")} with nothing logged`;
    case "invoice":
      return `Found ${of(n, "late invoice", "late invoices")}`;
    case "orders":
      return `Found ${of(n, "paid order", "paid orders")} not marked as sent`;
    case "after":
      return `Found ${of(n, "customer", "customers")} to thank`;
    case "stock":
      return "Wrote an order for the top sellers running out";
    default:
      return `Found ${n} to look at`;
  }
}

/** An automation that's on, with nothing waiting and nothing done yet. */
export const IDLE_LINE: Record<RuleKey, string> = {
  reply: "Every enquiry has an answer",
  deals: "Nothing to update yet",
  quote: "No quote needs chasing",
  quiet: "No deal has gone quiet",
  weekly: "The first one is on its way",
  invoice: "No invoice is late",
  orders: "Every paid order has gone out",
  after: "Nobody to thank yet",
  review: "Nobody to ask yet",
  cart: "No carts to chase yet",
  stock: "Top sellers have enough stock",
};
