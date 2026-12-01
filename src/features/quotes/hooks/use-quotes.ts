// features/quotes/hooks/use-quotes.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  ListQuotesParams,
  Quote,
  QuoteStatus,
  QuoteWithItems,
} from "../types/quote.type";

type ListQuotesResponse = {
  rows: Quote[];
  count: number;
  limit: number;
  offset: number;
};

type CreateQuoteItemInput = {
  productId?: string | null;
  variantId?: string | null;
  name: string;
  variantLabel?: string | null;
  attributes?: Record<string, unknown> | null;
  imageUrl?: string | null;
  quantity?: number;
  /** A custom line's price (no product), in whole currency units. */
  unitPrice?: number;
};

type CreateQuoteInput = {
  storeId: string;
  customerId?: string | null;
  customerName?: string;
  customerEmail?: string;
  customerNote?: string | null;
  paymentTerms?: string | null;
  meta?: Record<string, unknown> | null;
  expiresAt?: string | null;
  items: CreateQuoteItemInput[];
};

type UpdateQuoteInput = {
  id: string;
  customerId?: string | null;
  customerName?: string;
  customerEmail?: string;
  customerNote?: string | null;
  paymentTerms?: string | null;
  /** YYYY-MM-DD, printed as "Valid until" on the PDF; null clears it. */
  expiresAt?: string | null;
  meta?: Record<string, unknown> | null;
  status?: QuoteStatus;
};

type AddQuoteItemsInput = {
  quoteId: string;
  items: {
    variantId?: string | null;
    quantity?: number;
  }[];
};

type AddQuoteCustomItemInput = {
  quoteId: string;
  name: string;
  unitPrice: number;
  quantity?: number;
  note?: string | null;
};

type UpdateQuoteItemsInput = {
  quoteId: string;
  items: {
    itemId: string;
    /** Omit to leave quantity unchanged. */
    quantity?: number;
    /** Despite the name, this is naira (major units), not kobo. Omit to
     * leave the price unchanged. */
    unitPriceMinor?: number;
    /** Omit to leave the tax selection unchanged; null clears it. */
    taxId?: string | null;
    taxExempt?: boolean;
    /** The line's description on the quote PDF; null clears it. */
    note?: string | null;
  }[];
};

type RemoveQuoteItemsInput = {
  quoteId: string;
  itemIds: string[];
};

type UpdateQuotePricingInput = {
  quoteId: string;
  /** Naira. Setting this clears discountPercent server-side. */
  discountMinor?: number;
  /** 0-100. Setting this clears discountMinor server-side. */
  discountPercent?: number;
  shippingMinor?: number;
  adjustmentMinor?: number;
  taxInclusive?: boolean;
};

export function useGetQuotes(
  session: Session | null,
  axios: AxiosInstance,
  params: ListQuotesParams,
) {
  return useQuery({
    queryKey: ["quotes", params],
    enabled: !!session?.backendTokens?.accessToken && !!params.storeId,
    queryFn: async (): Promise<ListQuotesResponse> => {
      const res = await axios.get("/api/quotes", { params });
      return res.data.data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useGetQuote(
  session: Session | null,
  axios: AxiosInstance,
  id?: string,
) {
  return useQuery({
    queryKey: ["quotes", id],
    enabled: !!session?.backendTokens?.accessToken && !!id,
    queryFn: async (): Promise<QuoteWithItems> => {
      const res = await axios.get(`/api/quotes/${id}`);
      return res.data.data;
    },
  });
}

export function useCreateQuote(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateQuoteInput): Promise<Quote> => {
      const res = await axios.post("/api/quotes", payload);
      return res.data.data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", data.id] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useUpdateQuote(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateQuoteInput): Promise<Quote> => {
      const { id, ...body } = payload;
      const res = await axios.patch(`/api/quotes/${id}`, body);
      return res.data.data;
    },
    onSuccess: (data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.id] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useUpdateQuoteStatus(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { id: string; status: QuoteStatus }) => {
      const res = await axios.patch(`/api/quotes/${args.id}`, {
        status: args.status,
      });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.id] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useAddQuoteItems(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddQuoteItemsInput): Promise<Quote> => {
      const res = await axios.post(`/api/quotes/${payload.quoteId}/items`, {
        items: payload.items,
      });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useAddQuoteCustomItem(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddQuoteCustomItemInput): Promise<Quote> => {
      const res = await axios.post(
        `/api/quotes/${payload.quoteId}/custom-items`,
        {
          name: payload.name,
          unitPrice: payload.unitPrice,
          quantity: payload.quantity,
          note: payload.note,
        },
      );
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export type SendQuoteInput = {
  quoteId: string;
  /** Overrides the quote's Bill To email for this send only. */
  toEmail?: string;
  message?: string;
};

/** Email the quote PDF to the customer (POST /quotes/:id/send). */
export function useSendQuoteToCustomer(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      quoteId,
      ...body
    }: SendQuoteInput): Promise<{ sentAt: string; toEmail: string }> => {
      const res = await axios.post(`/api/quotes/${quoteId}/send`, body);
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useUpdateQuoteItems(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateQuoteItemsInput): Promise<Quote> => {
      const res = await axios.patch(`/api/quotes/${payload.quoteId}/items`, {
        items: payload.items,
      });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useUpdateQuotePricing(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateQuotePricingInput): Promise<Quote> => {
      const { quoteId, ...body } = payload;
      const res = await axios.patch(`/api/quotes/${quoteId}/pricing`, body);
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useRemoveQuoteItems(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: RemoveQuoteItemsInput): Promise<Quote> => {
      const res = await axios.delete(`/api/quotes/${payload.quoteId}/items`, {
        data: {
          itemIds: payload.itemIds,
        },
      });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useDeleteQuote(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<{ success: true }> => {
      const res = await axios.delete(`/api/quotes/${id}`);
      return res.data.data;
    },
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.removeQueries({ queryKey: ["quotes", id] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useDownloadQuotePdf(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (args: { quoteId: string }) => {
      const res = await axios.post(`/api/quotes/${args.quoteId}/pdf`);
      return res.data.data as { pdfUrl: string; fileName: string };
    },
    onSuccess: (data) => {
      window.open(data.pdfUrl, "_blank");
    },
  });
}
