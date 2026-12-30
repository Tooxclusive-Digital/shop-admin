export type StageType = "open" | "on_hold" | "won" | "lost";
export type StageTrigger =
  | "quote_sent"
  | "quote_converted"
  | "deposit_paid"
  | "invoice_paid"
  | "order_fulfilled";

export type DealSource =
  | "website"
  | "instagram"
  | "whatsapp"
  | "referral"
  | "exhibition"
  | "returning"
  | "walk_in"
  | "other";

export type OnHoldReason =
  "price" | "approval" | "sample" | "not_ready" | "has_stock" | "other";

export type LostReason =
  | "price"
  | "competitor"
  | "no_budget"
  | "no_response"
  | "bought_elsewhere"
  | "deadline"
  | "cancelled"
  | "other";

export type Stage = {
  id: string;
  pipelineId: string;
  name: string;
  position: number;
  type: StageType;
  trigger: StageTrigger | null;
  followUpDays: number | null;
  followUpOnNeededBy: boolean;
  winProbability: number;
  afterWonFollowUps: { days: number; title: string }[];
  dealCount: number;
};

export type TemplateStage = {
  name: string;
  type: StageType;
  followUpDays: number | null;
  followUpOnNeededBy?: boolean;
  trigger?: StageTrigger | null;
  winProbability: number;
  afterWonFollowUps?: { days: number; title: string }[];
};

export type PipelineTemplate = {
  key: string;
  name: string;
  stages: TemplateStage[];
};

/** One of a store's pipelines, as the switcher lists it. */
export type PipelineSummary = {
  id: string;
  name: string;
  templateKey: string;
  position: number;
  stageCount: number;
  /** Open and on-hold deals this person can see, and their total. */
  liveDealCount: number;
  liveTotalMinor: number;
  /** Where the store's website enquiries open deals. */
  websiteLeads: boolean;
};

/**
 * Website enquiries and quote requests: the pipeline they open deals in
 * (null: they don't), and who owns them (null: nobody, to hand out).
 */
export type WebsiteLeads = {
  pipelineId: string | null;
  ownerUserId: string | null;
};

/** The store's pipelines and one pipeline's stages. */
export type Pipeline =
  | {
      storeId: string;
      isSetUp: true;
      pipelines: PipelineSummary[];
      /** The pipeline the stages belong to. */
      pipelineId: string;
      templateKey: string;
      templates: PipelineTemplate[];
      stages: Stage[];
      websiteLeads: WebsiteLeads;
    }
  | {
      storeId: string;
      isSetUp: false;
      suggestedTemplateKey: string;
      templates: PipelineTemplate[];
      pipelines: PipelineSummary[];
      pipelineId: null;
      stages: Stage[];
      websiteLeads: WebsiteLeads;
    };

/** A stage taken out of a pipeline, which can be restored. */
export type RemovedStage = {
  id: string;
  name: string;
  type: StageType;
  archivedAt: string;
  archivedBy: string | null;
};

export type Person = { id: string; name: string };

/**
 * A deal's quotes, and the order and invoices they became. Every amount
 * in minor units (kobo), converted by the server.
 */
export type DealSales = {
  quotes: {
    id: string;
    quoteNumber: string | null;
    status: string;
    totalMinor: number;
    currency: string | null;
    sentAt: string | null;
    archivedAt: string | null;
    createdAt: string;
    convertedOrderId: string | null;
  }[];
  orders: {
    id: string;
    orderNumber: string;
    status: string;
    currency: string;
    totalMinor: number;
  }[];
  invoices: {
    id: string;
    number: string | null;
    status: string;
    totalMinor: number;
    paidMinor: number;
    balanceMinor: number;
    currency: string;
  }[];
};

/** Someone on a deal besides its owner. */
export type Collaborator = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  addedAt: string;
};

export type DealCard = {
  id: string;
  stageId: string;
  title: string;
  /** Minor units (kobo for NGN). */
  valueMinor: number;
  currency: string;
  customer: { id: string; name: string };
  owner: Person | null;
  nextFollowUpAt: string | null;
  /** What the next follow-up says to do; null when it only has a date. */
  nextStep?: string | null;
  neededBy: string | null;
  stageEnteredAt: string;
  onHoldReason: OnHoldReason | null;
  source: DealSource;
  version: number;
};

/** What every column of the board carries. */
export type CardPile = {
  count: number;
  totalMinor: number;
  deals: DealCard[];
  hasMore: boolean;
};

export type ClosedColumn = CardPile & {
  id: string;
  name: string;
  type: StageType;
};

export type BoardColumn = Stage & {
  count: number;
  totalMinor: number;
  deals: DealCard[];
  hasMore: boolean;
};

export type BoardSummary = {
  openCount: number;
  openTotalMinor: number;
  weightedMinor: number;
  dueToday: number;
  overdue: number;
  /**
   * Won: this calendar month's, or, for a month's deals, those of them
   * won so far.
   */
  wonThisMonthCount: number;
  wonThisMonthMinor: number;
  /** Deals opened in the month shown; null for all deals. */
  openedCount: number | null;
};

export type Board =
  | { storeId: string; isSetUp: false }
  | {
      storeId: string;
      isSetUp: true;
      pipelineId: string;
      currency: string;
      whose: "mine" | "everyone";
      canReadAll: boolean;
      /** YYYY-MM: the deals opened that month. Null: every deal. */
      month: string | null;
      /** Open and on-hold deals from other months, under the same filters. */
      otherMonthsOpen: number;
      summary: BoardSummary;
      /** Won and lost, the board's last columns, latest closed first. */
      closedStages: ClosedColumn[];
      /** Archived deals, whatever their stage, in a column after those. */
      archived: CardPile;
      stages: BoardColumn[];
    };

export type BoardSort = "next_follow_up" | "value" | "newest" | "needed_by";
/** "due" is overdue and today together: what needs attention. */
export type FollowUpFilter = "due" | "overdue" | "today" | "upcoming";

export type BoardFilters = {
  storeId: string;
  /** YYYY-MM: deals opened that month (Lagos). Left out, every deal. */
  month?: string;
  pipelineId?: string;
  whose?: "mine" | "everyone";
  source?: DealSource;
  followUp?: FollowUpFilter;
  q?: string;
  sort?: BoardSort;
};

export type DealListSort =
  BoardSort | "customer" | "stage" | "owner" | "source" | "in_stage";

export type DealListFilters = Omit<BoardFilters, "sort"> & {
  /** One stage of any kind; left out, every live stage. */
  stageId?: string;
  archived?: boolean;
  sort?: DealListSort;
  dir?: "asc" | "desc";
};

export type DealListPage = {
  deals: DealCard[];
  total: number;
  hasMore: boolean;
};

/** What to do to every ticked deal. */
export type BulkDealAction =
  | ({ action: "move"; stageId: string } & Omit<
      MoveDealInput,
      "stageId" | "version"
    >)
  | { action: "owner"; ownerUserId: string | null }
  | { action: "snooze"; dueOn: string }
  | { action: "archive" };

export type BulkDealsInput = BulkDealAction & {
  /** Each with the version shown; one changed since is skipped. */
  deals: { id: string; version: number }[];
};

export type BulkDealsResult = {
  done: { id: string; moveId: string | null }[];
  failed: { id: string; message: string }[];
};

export type DealProduct = {
  id: string;
  productId: string | null;
  variantId: string | null;
  name: string;
  sku: string | null;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  /** Sellable in the deal's store now; null for a written-in line. */
  inStock: number | null;
  /** Today's catalogue price; differs from unitPriceMinor when it moved. */
  currentPriceMinor: number | null;
};

/** What the editor sends: a catalogue variant or a written-in line. */
export type DealProductInput = {
  variantId?: string | null;
  name?: string | null;
  quantity: number;
  unitPriceMinor?: number | null;
};

export type DealDetail = {
  deal: {
    id: string;
    storeId: string;
    pipelineId: string;
    title: string;
    productInterest: string | null;
    valueMinor: number;
    valueFollowsProducts: boolean;
    currency: string;
    source: DealSource;
    neededBy: string | null;
    nextFollowUpAt: string | null;
    stageId: string;
    stageEnteredAt: string;
    onHoldReason: OnHoldReason | null;
    lostReason: LostReason | null;
    lostNote: string | null;
    wonAt: string | null;
    lostAt: string | null;
    archivedAt: string | null;
    createdAt: string;
    version: number;
    owner: Person | null;
    /**
     * The quote the value follows (or would, if it was typed): its latest
     * priced one. Its total has the tax, discount and shipping in.
     */
    valueQuote: {
      id: string;
      quoteNumber: string | null;
      totalMinor: number;
      taxMinor: number;
    } | null;
  };
  /** Everyone else on the deal, in the order they were added. */
  collaborators: Collaborator[];
  sales: DealSales;
  stage: { id: string; name: string; type: StageType } | null;
  stages: Stage[];
  products: DealProduct[];
  customer: {
    id: string;
    displayName: string;
    companyName: string | null;
    phone: string | null;
    email: string | null;
    isActive: boolean;
  } | null;
  customerStats: CustomerStats;
  nextFollowUp: {
    id: string;
    body: string | null;
    dueAt: string;
    assignee: Person | null;
  } | null;
  /** managePeople: the owner or a manager, on a deal that isn't archived. */
  can: { update: boolean; changeOwner: boolean; managePeople: boolean };
};

export type CustomerStats = {
  currency: string;
  ordersCount: number;
  spentMinor: number;
  lastOrderAt: string | null;
  unpaidMinor: number;
  recentOrders: {
    id: string;
    orderNumber: string;
    totalMinor: number;
    status: string;
    createdAt: string;
  }[];
  openInvoices: {
    id: string;
    number: string | null;
    totalMinor: number;
    balanceMinor: number;
    status: string;
    issuedAt: string | null;
  }[];
};

export type ActivityType =
  | "created"
  | "note"
  | "call"
  | "whatsapp"
  | "instagram"
  | "email"
  | "visit"
  | "stage_change"
  | "field_change"
  | "follow_up";

export type Activity = {
  id: string;
  type: ActivityType;
  body: string | null;
  occurredAt: string;
  dueAt: string | null;
  doneAt: string | null;
  meta: Record<string, unknown> | null;
  createdBy: Person | null;
  assignedTo: Person | null;
  attachments: {
    name: string;
    size: number;
    contentType: string;
    url: string | null;
  }[];
};

export type LoggableType =
  "note" | "call" | "whatsapp" | "instagram" | "email" | "visit" | "follow_up";

/** What gets logged when a follow-up is ticked off: anything but another. */
export type OutcomeType = Exclude<LoggableType, "follow_up">;

/** A deal timeline's tabs. */
export type TimelineTab =
  "timeline" | "notes" | "activities" | "follow_ups" | "stages" | "files";

/** How much is under each of the timeline's tabs. */
export type TimelineCounts = {
  notes: number;
  activities: number;
  followUps: number;
  stages: number;
  /** Files, not the entries they came on. */
  files: number;
};

export type CustomerMatch =
  | { customer: null }
  | {
      customer: { id: string; displayName: string; phone: string | null };
      stats: {
        ordersCount: number;
        spentMinor: number;
        lastOrderAt: string | null;
        currency: string;
      };
      openDeal: { id: string; title: string; stageName: string } | null;
    };

export type AssignableUser = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  isYou: boolean;
};

export type CreateDealInput = {
  storeId: string;
  /** Left out, the stage's pipeline, or the store's first. */
  pipelineId?: string | null;
  customerId?: string | null;
  customer?: { name: string; phone?: string | null; email?: string | null };
  /** Left out, the deal is named after its products. */
  title?: string | null;
  productInterest?: string | null;
  /** Left out, the value follows the products' total. */
  valueMinor?: number | null;
  products?: DealProductInput[];
  source?: DealSource;
  stageId?: string | null;
  ownerUserId?: string | null;
  nextFollowUpOn?: string | null;
  neededBy?: string | null;
  /** YYYY-MM-DD: the day it came in, for a deal added after the fact. */
  openedOn?: string | null;
};

export type UpdateDealInput = {
  version: number;
  title?: string;
  productInterest?: string | null;
  valueMinor?: number;
  valueFollowsProducts?: boolean;
  source?: DealSource;
  ownerUserId?: string | null;
  neededBy?: string | null;
};

export type MoveDealInput = {
  stageId: string;
  version?: number;
  nextFollowUpOn?: string | null;
  onHoldReason?: OnHoldReason | null;
  lostReason?: LostReason | null;
  lostNote?: string | null;
};

// ---------------- Follow-ups ----------------

export type FollowUpTab = "due" | "upcoming" | "done";

export type FollowUpFilters = {
  tab: FollowUpTab;
  /** Left out, every store the person works in. */
  storeId?: string;
  whose?: "mine" | "everyone";
  q?: string;
};

export type FollowUpRow = {
  id: string;
  dealId: string;
  body: string | null;
  dueAt: string;
  doneAt: string | null;
  dealTitle: string;
  customerId: string;
  customerName: string;
  storeId: string;
  storeName: string;
  pipelineId: string;
  stageId: string;
  stageName: string;
  stageType: StageType;
  /** Place among the pipeline's open stages, for its colour. */
  stageOpenRank: number;
  /** Ticking it off needs the next one: the deal's only open follow-up. */
  isLast: boolean;
  whose: { id: string; name: string; isYou: boolean } | null;
};

export type FollowUpCounts = {
  overdue: number;
  today: number;
  upcoming: number;
  doneThisWeek: number;
};

export type FollowUpPage = {
  tab: FollowUpTab;
  whose: "mine" | "everyone";
  canReadAll: boolean;
  /** Lagos today, as the server sees it. */
  today: string;
  counts: FollowUpCounts;
  total: number;
  hasMore: boolean;
  followUps: FollowUpRow[];
};
