export type Review = {
  id: string;
  companyId: string;
  /** One of the two: a product, or a booked service. */
  productId: string | null;
  serviceId: string | null;
  storeId: string | null;

  userId: string | null;

  authorName: string;
  authorEmail: string;

  rating: number;
  review: string;

  /** From a review link sent after a real order or appointment. */
  verified: boolean;
  orderId: string | null;
  appointmentId: string | null;

  // Joined in by the list endpoint.
  subjectType?: "product" | "service";
  subjectName?: string | null;
  productSlug?: string | null;
  orderNumber?: string | null;

  isApproved: boolean;
  approvedAt: string | Date | null;

  moderationNote: string | null;
  moderatedByUserId: string | null;
  moderatedAt: string | Date | null;

  createdAt: string | Date;
  updatedAt: string | Date;

  deletedAt?: string | Date | null;
};

export type ReviewQuery = {
  productId?: string;
  search?: string;
  isApproved?: boolean;
  limit?: number;
  offset?: number;
  storeId?: string;
};

export type UpdateReviewPayload = {
  // allow partial moderation updates
  isApproved?: boolean;
  rating?: number;
  review?: string;
  moderationNote?: string;
};
