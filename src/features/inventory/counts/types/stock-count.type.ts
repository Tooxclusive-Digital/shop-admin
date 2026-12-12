export type StockCountStatus = "open" | "completed" | "cancelled";

/** A count on the Stock counts list. */
export type StockCountListItem = {
  id: string;
  reference: string;
  status: StockCountStatus;
  note: string | null;
  locationId: string;
  locationName: string | null;
  createdAt: string;
  completedAt: string | null;
  createdBy: string | null;
  /** Items counted. */
  lines: number;
  /** Once applied: items whose count differed from what the system had. */
  off: number;
  /** Once applied: units found (+) or missing (−) across the count. */
  variance: number;
};

export type StockCountLine = {
  productVariantId: string;
  productName: string | null;
  variantTitle: string | null;
  sku: string | null;
  counted: number;
  /** What the system had when the count was applied; null while open. */
  expected: number | null;
  /** Cost price when applied. */
  unitCost: number | null;
  /** On hand at the location now. */
  onHand: number;
  updatedAt: string;
};

export type StockCountDetail = {
  id: string;
  companyId: string;
  storeId: string;
  locationId: string;
  locationName: string | null;
  reference: string;
  status: StockCountStatus;
  note: string | null;
  createdBy: string | null;
  createdByName: string | null;
  completedBy: string | null;
  completedByName: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  lines: StockCountLine[];
};
