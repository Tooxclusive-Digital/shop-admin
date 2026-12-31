export type RuleKey =
  | "reply"
  | "deals"
  | "quote"
  | "quiet"
  | "weekly"
  | "invoice"
  | "orders"
  | "after"
  | "review"
  | "cart"
  | "stock";

/** `auto`: does it by itself. `ask`: gets it ready for a person. */
export type RuleMode = "auto" | "ask" | "off";

export type Channel = "whatsapp" | "email";

export type RuleConfig = Record<string, unknown>;

export type Automation = {
  key: RuleKey;
  mode: RuleMode;
  modes: RuleMode[];
  config: RuleConfig;
  /** How many are waiting for a person. */
  waiting: number;
  /** Who it is, when only one is waiting and they have a name. */
  waitingFor: string | null;
  /** By itself, and by people with what it gave them. The week is from
   *  Monday. */
  done: { today: number; week: number };
  last: { text: string; at: string } | null;
  /** Something to turn on first. */
  needs: "reviews_plugin" | null;
};

export type LogEntry = {
  rule: RuleKey;
  event: string;
  text: string;
  count: number;
  byItself: boolean;
  /** YYYY-MM-DD, in Lagos. */
  day: string;
  at: string;
};

export type TeamMember = {
  id: string;
  name: string;
  /** Can be given deals. */
  selling: boolean;
};

export type AutomationsBoard = {
  /** Can turn automations on and off, and share work out. */
  canManage: boolean;
  seesEveryone: boolean;
  /** The Sales CRM is on, so the automations that work on deals show. */
  crm: boolean;
  team: TeamMember[];
  rules: Automation[];
  waiting: number;
  recent: LogEntry[];
  /** What one email costs, in email credits. */
  emailCredits: number;
};

export type StockLine = {
  variantId: string;
  name: string;
  left: number;
  sold: number;
  quantity: number;
};

export type WaitingItem = {
  id: string;
  /** Which message it is ("first", "second"), part of what makes it unique. */
  step: string;
  name: string;
  /** What it's about: "Corner sofa", "INV-0231", "#1047". */
  item: string;
  amountMinor: number | null;
  currency: string;
  since: string;
  dealId: string | null;
  customerId: string | null;
  owner: { id: string; name: string } | null;
  email: string | null;
  phone: string | null;
  /** How it would go; null when there's no way to reach them. */
  channel: Channel | null;
  /** An earlier email about it didn't go. */
  failed: boolean;
  lines?: StockLine[];
};

export type OpenedItem = {
  /** `at` is null for how things stand now. */
  trail: { at: string | null; text: string }[];
  channel: Channel | null;
  message: string | null;
  /** Written by AI, rather than from the store's own wording. */
  ai: boolean;
};

export type ItemAction =
  "email" | "sent" | "skip" | "close" | "keep" | "mark_sent";

export type ActInput = {
  storeId: string;
  action: ItemAction;
  items: { id: string; step: string }[];
  message?: string;
};

export type ActResult = {
  done: { id: string; actionId: string | null }[];
  failed: { id: string; name: string; message: string }[];
};

export type Moved = { dealId: string; from: string | null; to: string };

export type Preview = {
  /** Would go out by itself, starting from the next hour it sends in. */
  byItself: number;
  waiting: number;
  credits: number;
};
