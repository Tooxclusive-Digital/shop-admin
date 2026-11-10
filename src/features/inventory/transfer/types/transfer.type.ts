/**
 * The steps (docs/transfers/plan.md). `pending` is a draft and `completed`
 * is received; the names are the backend's, kept from before the steps.
 */
export type TransferStatus =
  | "requested"
  | "pending"
  | "in_transit"
  | "partially_received"
  | "completed"
  | "cancelled";

export type TransferItemRow = {
  id: string;
  productVariantId: string;
  quantity: number;
  // if your API does NOT include productName/sku yet, we'll map from inventory rows later (optional)
  productName?: string;
  variantTitle?: string | null;
  sku?: string | null;
};

export type TransferRow = {
  id: string;
  companyId: string;
  fromLocationId: string;
  toLocationId: string;
  reference?: string | null;
  notes?: string | null;
  status: TransferStatus;
  createdAt?: string; // depends on schema
  items: TransferItemRow[];
};

export type TransferListItem = {
  id: string;
  companyId: string;
  fromLocationId: string;
  toLocationId: string;

  fromLocationName: string | null;
  toLocationName: string | null;

  /** Each end's store: they differ on a transfer between stores. */
  fromStoreId?: string | null;
  toStoreId?: string | null;
  fromStoreName?: string | null;
  toStoreName?: string | null;

  reference: string | null;
  status: TransferStatus;
  notes: string | null;

  requestedBy?: string | null;
  dispatchedAt?: string | null;

  createdAt: string;
  updatedAt: string;
  completedAt: string | null;

  itemsCount: number;
  totalQuantity: number;

  items: {
    id: string;
    productVariantId: string;
    /** Planned. */
    quantity: number;
    quantityDispatched?: number;
    quantityReceived?: number;
    quantityDamaged?: number;
    productName: string | null;
    variantTitle: string | null;
    sku: string | null;
  }[];
};

export type TransferActivityItemChange = {
  productVariantId: string;
  productName: string | null;
  variantTitle: string | null;
  sku: string | null;
  /** 0 when the line was added; null when the earlier list isn't on record. */
  before: number | null;
  /** 0 when the line was removed. */
  after: number;
};

/** One entry of a transfer's audit trail, from GET /inventory/transfers/:id. */
export type TransferActivity = {
  id: string;
  at: string;
  /** The person's name; null once their account is gone. */
  by: string | null;
  kind: "created" | "status" | "items" | "updated";
  /** Which step it was; null on entries from before the steps. */
  step?: string | null;
  fromStatus: string | null;
  toStatus: string | null;
  /** The note given with a status change. */
  note: string | null;
  /** On "created", the lines it started with; on "items", what changed. */
  itemChanges: TransferActivityItemChange[];
};

/** A single transfer: its lines and its audit trail, newest first. */
export type TransferDetail = Omit<
  TransferListItem,
  "items" | "itemsCount" | "totalQuantity"
> & {
  /** "warehouse" | "store" | …, for the page's location icons. */
  fromLocationType?: string | null;
  toLocationType?: string | null;
  requestedAt?: string | null;
  dispatchedBy?: string | null;
  receivedBy?: string | null;
  cancelledBy?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  /** False on a transfer marked in transit before dispatch moved stock. */
  stockOut?: boolean;
  requestedByName?: string | null;
  dispatchedByName?: string | null;
  receivedByName?: string | null;
  cancelledByName?: string | null;
  /** Between two stores of the company (docs/transfers/plan.md, phase 3). */
  crossStore?: boolean;
  items: (TransferListItem["items"][number] & {
    productId: string | null;
    /** Between stores: the destination store's variant for this line;
     *  null until matched or, with no match, until dispatch copies it. */
    toVariantId?: string | null;
    /** Dispatch made toVariant's product: a Draft to check and publish. */
    toVariantCreated?: boolean;
    toVariant?: DestinationVariant | null;
    quantityWrittenOff?: number;
    quantityReturned?: number;
    /** Still to arrive or be settled. */
    quantityShortfall?: number;
  })[];
  /** Missing until the backend that returns it is live. */
  activity?: TransferActivity[];
};

/** A line's variant in the destination store, on a transfer between stores. */
export type DestinationVariant = {
  id: string;
  productId: string;
  productName: string | null;
  title: string | null;
  sku: string | null;
  productStatus: string | null;
};

/** How a destination variant was found (POST /inventory/transfers/match). */
export type MatchSource = "linked" | "barcode" | "name";

export type TransferMatch = {
  crossStore: boolean;
  toStoreId: string;
  lines: {
    productVariantId: string;
    match: (DestinationVariant & { how: MatchSource }) | null;
  }[];
};

/** A location either end of a transfer can be, in any of the person's stores. */
export type TransferPlace = {
  locationId: string;
  name: string;
  type?: string | null;
  storeId: string;
  storeName: string | null;
};
