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
  itemCount: number;
  locationName: string | null;
  rider: { id: string; name: string | null } | null;
  isMine: boolean;
  failedReason: FailedReason | null;
  failedCount: number;
  verifiedBy: "code" | "fallback" | null;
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
  rider: { id: string; name: string | null } | null;
  isMine: boolean;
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
  verifiedBy: "code" | "fallback" | null;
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
  | { kind: "claim" | "release" | "out" | "resend-code" | "review" }
  | { kind: "deliver"; code: string }
  | {
      kind: "deliver-without-code";
      receiverName: string;
      photoKey: string;
    }
  | { kind: "fail"; reason: FailedReason; note?: string }
  | { kind: "assign"; riderId: string | null }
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
