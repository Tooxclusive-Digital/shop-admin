export type StageType = "open" | "on_hold" | "won" | "lost";
export type StageTrigger =
  "quote_sent" | "quote_converted" | "deposit_paid" | "invoice_paid";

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

export type Pipeline =
  | {
      storeId: string;
      isSetUp: true;
      templateKey: string;
      stages: Stage[];
    }
  | {
      storeId: string;
      isSetUp: false;
      suggestedTemplateKey: string;
      templates: PipelineTemplate[];
      stages: Stage[];
    };

export type Person = { id: string; name: string };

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
  neededBy: string | null;
  stageEnteredAt: string;
  onHoldReason: OnHoldReason | null;
  source: DealSource;
  version: number;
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
  wonThisMonthCount: number;
  wonThisMonthMinor: number;
};

export type Board =
  | { storeId: string; isSetUp: false }
  | {
      storeId: string;
      isSetUp: true;
      currency: string;
      whose: "mine" | "everyone";
      canReadAll: boolean;
      summary: BoardSummary;
      closedStages: {
        id: string;
        name: string;
        type: StageType;
        count: number;
        totalMinor: number;
      }[];
      stages: BoardColumn[];
    };

export type BoardSort = "next_follow_up" | "value" | "newest" | "needed_by";
export type FollowUpFilter = "overdue" | "today" | "upcoming";

export type BoardFilters = {
  storeId: string;
  whose?: "mine" | "everyone";
  source?: DealSource;
  followUp?: FollowUpFilter;
  q?: string;
  sort?: BoardSort;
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
  };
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
  can: { update: boolean; changeOwner: boolean };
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
