// features/deliveries/hooks/use-deliveries.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";

/**
 * Deliveries by the store's own riders (docs/deliveries/plan.md). Riders
 * see what they need and no prices; managers assign, cancel and check.
 */

export type DeliveryStatus =
  "waiting" | "ready" | "out" | "delivered" | "failed" | "cancelled";

export type DeliveryTab = "new" | "mine" | "riders" | "done";

/** How a store's riders confirm a delivery (Settings → Deliveries). */
export type DeliveryProof = "tap" | "photo" | "code";

/** How a delivery was confirmed: the customer's code, no code (photo and
 * name, flagged), a photo, a tap, or the customer's "I've got it". */
export type DeliveryVerifiedBy =
  "code" | "fallback" | "photo" | "tap" | "customer";

/** Who has it: a rider with an account, or someone the office named
 * (id null). */
export type DeliveryRider = { id: string | null; name: string | null };

export type CourierKey = "gig" | "fez" | "redstar" | "dhl" | "other";

/** Couriers the office can send a delivery with (docs/deliveries/
 * tracking.md). Bus-park waybills and the rest go under Other, by name. */
export const COURIERS: { value: CourierKey; label: string }[] = [
  { value: "gig", label: "GIG Logistics" },
  { value: "fez", label: "Fez Delivery" },
  { value: "redstar", label: "Red Star Express" },
  { value: "dhl", label: "DHL" },
  { value: "other", label: "Other" },
];

/** A courier carrying it instead of a rider, and its own number. */
export type DeliveryCourier = {
  key: CourierKey;
  name: string | null;
  ref: string | null;
};

/** The courier picked in Send out or Give to. */
export type CourierPick = {
  courier?: CourierKey;
  courierName?: string | null;
  courierRef?: string | null;
};

export type FailedReason =
  "not_home" | "wrong_address" | "refused" | "unreachable" | "other";

export const FAILED_REASONS: { value: FailedReason; label: string }[] = [
  { value: "not_home", label: "Not home" },
  { value: "wrong_address", label: "Wrong address" },
  { value: "refused", label: "Refused" },
  { value: "unreachable", label: "Couldn't reach them" },
  { value: "other", label: "Other" },
];

export type DeliveryListItem = {
  id: string;
  orderId: string;
  orderNumber: string;
  status: DeliveryStatus;
  packed: boolean;
  paid: boolean;
  area: string | null;
  /** The shopper's tracking number, shown 7KQ4-M9XP. */
  trackingCode?: string | null;
  customerName?: string | null;
  itemCount: number;
  locationName: string | null;
  rider: DeliveryRider | null;
  /** Set when a courier has it; `rider` then holds its name. */
  courier?: DeliveryCourier | null;
  isMine: boolean;
  failedReason: FailedReason | null;
  failedCount: number;
  verifiedBy: DeliveryVerifiedBy | null;
  flagged: boolean;
  createdAt: string;
  outAt: string | null;
  deliveredAt: string | null;
  updatedAt: string;
};

export type DeliveryList = {
  tab: DeliveryTab;
  counts: { new: number; mine: number; riders: number | null };
  items: DeliveryListItem[];
};

export type DeliveryDetail = {
  id: string;
  orderId: string;
  orderNumber: string;
  storeId: string;
  storeName: string | null;
  status: DeliveryStatus;
  packed: boolean;
  packedAt: string | null;
  paid: boolean;
  locationId: string | null;
  locationName: string | null;
  rider: DeliveryRider | null;
  /** Set when a courier has it; `rider` then holds its name. */
  courier?: DeliveryCourier | null;
  /** The shopper's tracking number, shown 7KQ4-M9XP. */
  trackingCode?: string | null;
  isMine: boolean;
  /** The store's setting, and whether this delivery has a code (it went
   * out while the store used codes). */
  proof: DeliveryProof;
  hasCode: boolean;
  customer: { name: string | null; phone: string | null };
  address: {
    line1: string | null;
    line2: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    oneLine: string | null;
  };
  area: string | null;
  methodLabel: string | null;
  items: {
    id: string;
    name: string;
    detail: string | null;
    sku: string | null;
    quantity: number;
    imageUrl: string | null;
  }[];
  claimedAt: string | null;
  outAt: string | null;
  deliveredAt: string | null;
  codeSentAt: string | null;
  codeTriesLeft: number;
  verifiedBy: DeliveryVerifiedBy | null;
  receiverName: string | null;
  proofPhotoUrl: string | null;
  flagged: boolean;
  reviewedAt: string | null;
  failedReason: FailedReason | null;
  failedReasonLabel: string | null;
  failedAt: string | null;
  failedCount: number;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  history: {
    id: string;
    type: string;
    message: string | null;
    createdAt: string;
    actorName: string | null;
  }[];
  can: {
    claim: boolean;
    release: boolean;
    goOut: boolean;
    finish: boolean;
    resendCode: boolean;
    assign: boolean;
    cancel: boolean;
    review: boolean;
  };
  /** Only on Out for delivery and Resend code. */
  codeSent?: boolean;
  /** Why the code didn't go: no email on the order, or the send failed. */
  codeProblem?: "no_email" | "failed" | null;
};

const KEY = ["deliveries"] as const;

export function useDeliveries(
  tab: DeliveryTab,
  opts: { storeId?: string | null; riderId?: string | null },
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [...KEY, "list", tab, opts.storeId ?? null, opts.riderId ?? null],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    // A shared queue: what's new changes while you look at it.
    refetchInterval: 30_000,
    queryFn: async (): Promise<DeliveryList> => {
      const res = await axios.get(`/api/deliveries`, {
        params: {
          tab,
          storeId: opts.storeId ?? undefined,
          riderId: opts.riderId ?? undefined,
        },
      });
      return res.data.data;
    },
  });
}

export function useDelivery(
  id: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    enabled: !!id && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<DeliveryDetail> => {
      const res = await axios.get(`/api/deliveries/${id}`);
      return res.data.data;
    },
  });
}

/** The order page's panel: null when the order has no delivery. */
export function useOrderDelivery(
  orderId: string | null,
  enabled: boolean,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [...KEY, "order", orderId],
    enabled: enabled && !!orderId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<DeliveryDetail | null> => {
      const res = await axios.get(`/api/deliveries/order/${orderId}`);
      return res.data.data ?? null;
    },
  });
}

/** Who can be given this delivery. Managers only. */
export function useDeliveryRiders(
  id: string | null,
  enabled: boolean,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [...KEY, "riders", id],
    enabled: enabled && !!id,
    queryFn: async (): Promise<{ id: string; name: string | null }[]> => {
      const res = await axios.get(`/api/deliveries/${id}/riders`);
      return res.data.data;
    },
  });
}

type Step =
  | { kind: "claim" | "release" | "resend-code" | "review" }
  // Managers may say who's taking it: a rider, a name, or a courier.
  | ({
      kind: "out";
      riderId?: string | null;
      riderName?: string | null;
    } & CourierPick)
  // No code: a tap, with a photo when the store asks for one.
  | { kind: "delivered"; photoKey?: string; receiverName?: string }
  | { kind: "deliver"; code: string }
  | {
      kind: "deliver-without-code";
      receiverName: string;
      photoKey: string;
    }
  | { kind: "fail"; reason: FailedReason; note?: string }
  | ({
      kind: "assign";
      riderId: string | null;
      riderName?: string | null;
    } & CourierPick)
  | { kind: "cancel"; note?: string };

/** Every step on a delivery: one mutation, so each refreshes the same. */
export function useDeliveryStep(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      step,
    }: {
      id: string;
      step: Step;
    }): Promise<DeliveryDetail> => {
      const { kind, ...body } = step;
      const res = await axios.post(`/api/deliveries/${id}/${kind}`, body);
      return res.data.data;
    },
    onSuccess: (data) => {
      qc.setQueryData([...KEY, "detail", data.id], data);
      qc.invalidateQueries({ queryKey: KEY });
      // Delivered completes the order.
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => {
      // A wrong code still counts a try.
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

/** Couriers typed under Other before, newest first, to offer again. */
export function useTypedCouriers(enabled: boolean, axios: AxiosInstance) {
  return useQuery({
    queryKey: [...KEY, "couriers"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<string[]> => {
      const res = await axios.get(`/api/deliveries/couriers`);
      return (res.data.data ?? res.data)?.typed ?? [];
    },
  });
}

/** A manager opens a delivery for an order that has none. */
export function useStartDelivery(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string): Promise<DeliveryDetail> => {
      const res = await axios.post(`/api/deliveries/order/${orderId}/start`);
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

/**
 * The proof photo: a presigned PUT straight to storage, private. Returns
 * the key to send with Delivered.
 */
export async function uploadProofPhoto(
  axios: AxiosInstance,
  deliveryId: string,
  file: File,
): Promise<string> {
  const res = await axios.post(
    `/api/deliveries/${deliveryId}/proof-upload-url`,
    { fileName: file.name, contentType: file.type || "image/jpeg" },
  );
  const { key, uploadUrl } = res.data.data as {
    key: string;
    uploadUrl: string;
  };
  // Plain fetch: an Authorization header would break the signature.
  const put = await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type || "image/jpeg" },
  });
  if (!put.ok) throw new Error("The photo didn't upload. Try again.");
  return key;
}

const proofKey = (storeId: string | null) =>
  [...KEY, "proof", storeId] as const;

/** How the store confirms deliveries: tap, photo or code. */
export function useDeliveryProof(
  storeId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: proofKey(storeId),
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<{ mode: DeliveryProof }> => {
      const res = await axios.get(`/api/stores/${storeId}/delivery-proof`);
      return res.data.data ?? res.data;
    },
  });
}

export function useSetDeliveryProof(
  storeId: string | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mode: DeliveryProof) => {
      await axios.patch(`/api/stores/${storeId}/delivery-proof`, { mode });
      return mode;
    },
    onSuccess: (mode) => {
      qc.setQueryData(proofKey(storeId), { mode });
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
