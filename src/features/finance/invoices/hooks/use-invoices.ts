/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  Invoice,
  InvoiceWithLines,
  RecordInvoicePaymentInput,
} from "../types/invoice.type";
import type { UpdateInvoiceLineValues } from "../schema/invoice.schema";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";

/* -----------------------------
 * List invoices (headers only)
 * ------------------------------*/
// features/invoices/hooks/use-invoices.ts

export function useGetInvoices(
  params: {
    storeId?: string | null;
    status?: string;
    type?: string;
    q?: string;
    locationId?: string;
    limit?: number;
    offset?: number;
  },
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [
      "billing",
      "invoices",
      "list",
      params.storeId ?? "company-default",
      params.locationId ?? "all-locations",
      params.status ?? "all",
      params.type ?? "all",
      params.q ?? "",
      params.limit ?? 50,
      params.offset ?? 0,
    ],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<{
      // 👈 updated return type
      rows: Invoice[];
      count: number;
      limit: number;
      offset: number;
    }> => {
      const res = await axios.get("/api/invoices", { params });
      return res.data.data;
    },
  });
}

/* -----------------------------
 * Get invoice with lines
 * ------------------------------*/
export function useGetInvoiceWithLines(
  invoiceId: string | undefined,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "invoices", "detail", invoiceId],
    enabled: !!session?.backendTokens?.accessToken && !!invoiceId,
    queryFn: async (): Promise<InvoiceWithLines> => {
      const res = await axios.get(`/api/invoices/${invoiceId}`);
      return res.data.data;
    },
  });
}

/* -----------------------------
 * Update draft invoice line + recalc
 * ------------------------------*/
export function useUpdateInvoiceLine(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      lineId: string;
      input: UpdateInvoiceLineValues;
    }) => {
      const res = await axios.patch(
        `/api/invoices/${args.invoiceId}/lines/${args.lineId}`,
        args.input,
      );
      // assume backend returns { invoice, lines }
      return res.data.data as InvoiceWithLines;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
      qc.invalidateQueries({ queryKey: ["billing", "invoices", "list"] });
    },
  });
}

/* -----------------------------
 * Issue invoice
 * ------------------------------*/
export function useIssueInvoice(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { invoiceId: string; input: any }) => {
      const res = await axios.post(
        `/api/invoices/${args.invoiceId}/issue`,
        args.input,
      );
      return res.data.data as Invoice;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
      qc.invalidateQueries({ queryKey: ["billing", "invoices", "list"] });
      // The order page shows its invoice's next step (issue, then pay).
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateInvoiceDraft(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      input: { issuedAt?: string | null; dueAt?: string | null };
    }) => {
      const res = await axios.patch(
        `/api/invoices/${args.invoiceId}`,
        args.input,
      );
      return res.data.data as Invoice;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
      qc.invalidateQueries({ queryKey: ["billing", "invoices", "list"] });
    },
  });
}

/** The note printed under Notes on the invoice PDF; any invoice but void. */
export function useUpdateInvoiceNotes(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { invoiceId: string; notes: string | null }) => {
      const res = await axios.patch(`/api/invoices/${args.invoiceId}/notes`, {
        notes: args.notes,
      });
      return res.data.data as { id: string; notes: string | null };
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
    },
  });
}

/* -----------------------------
 * Generate + upload invoice PDF
 * ------------------------------*/

export function useGenerateInvoicePdf(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      templateId?: string;
      storeId?: string;
    }) => {
      const res = await axios.post(
        `/api/invoice-templates/${args.invoiceId}/pdf`,
        undefined, // 👈 NO BODY
        {
          params: {
            templateId: args.templateId,
            storeId: args.storeId,
          },
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      return res.data.data as {
        pdfUrl: string;
        fileName: string;
        generatedInvoiceId: string;
      };
    },
  });
}

/* -----------------------------
 * Generate / get public invoice link
 * ------------------------------*/
export function useGenerateInvoicePublicLink(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (args: { invoiceId: string }) => {
      const res = await axios.post(
        `/api/invoices/${args.invoiceId}/public-link`,
      );

      // returns invoice_public_links row
      return res.data.data as {
        token: string;
        invoiceId: string;
        enabled: boolean;
      };
    },
  });
}

export function useRecordInvoicePayment(
  invoiceId: string,
  form: any,
  setSubmitError: any,
  onClose: any,
) {
  const queryClient = useQueryClient();
  // useCreateMutation returns: (data, setError?, resetForm?, onClose?) => Promise<any>
  return useCreateMutation<RecordInvoicePaymentInput>({
    endpoint: `/api/invoices/${invoiceId}/payments`,
    successMessage: "Payment recorded successfully.",
    refetchKey: [
      { key: "billing", params: undefined },
      { key: "billing", params: ["payments"] },
      { key: "billing", params: ["invoices", "detail", invoiceId] },
      { key: "billing", params: ["invoices", "list"] },
      { key: "billing", params: ["payments", "list"] },
      { key: "billing", params: ["payments"] },
      // Store credit spent or kept from the payment.
      { key: "customers", params: undefined },
    ],
    onSuccess: () => {
      // useCreateMutation builds [key, params], which doesn't match the
      // longer keys above (["billing", ["invoices", "detail", id]] is not
      // a prefix of ["billing", "invoices", "detail", id]). These do, by
      // prefix: every invoice and payment query, the customer's credit,
      // and the order the invoice belongs to (its status, Payments card,
      // and the order page's Record Payment), which can now be paid from.
      for (const key of ["billing", "customers", "orders"]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      form.reset();
      setSubmitError(null);
      onClose();
    },
    onError: (errorMessage: string) => {
      setSubmitError(errorMessage);
    },
  });
}

export function useDownloadInvoicePdf(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      storeId?: string;
      templateId?: string;
    }) => {
      const res = await axios.post(
        `/api/invoice-templates/${args.invoiceId}/pdf`,
        undefined,
        {
          params: {
            storeId: args.storeId,
            templateId: args.templateId,
          },
        },
      );

      return res.data.data as {
        pdfUrl: string;
        fileName: string;
        generatedInvoiceId: string;
      };
    },
    onSuccess: (data) => {
      window.open(data.pdfUrl, "_blank");
    },
  });
}
