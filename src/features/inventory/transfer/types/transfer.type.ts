export type TransferStatus = "pending" | "completed" | "cancelled";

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

  reference: string | null;
  status: "pending" | "completed" | "cancelled" | "in_transit";
  notes: string | null;

  createdAt: string;
  updatedAt: string;
  completedAt: string | null;

  itemsCount: number;
  totalQuantity: number;

  items: {
    id: string;
    productVariantId: string;
    quantity: number;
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
  items: (TransferListItem["items"][number] & { productId: string | null })[];
  /** Missing until the backend that returns it is live. */
  activity?: TransferActivity[];
};
