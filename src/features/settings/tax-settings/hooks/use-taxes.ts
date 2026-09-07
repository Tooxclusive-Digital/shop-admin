import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { Tax, CreateTaxInput, UpdateTaxInput } from "../types/tax.type";

/* -----------------------------
 * List taxes
 * ------------------------------*/
export function useGetTaxes(
  params: { active?: boolean; storeId?: string | null },
  session: Session | null,
  axios: AxiosInstance,
) {
  const storeKey = params.storeId ?? "company-default";
  const activeKey =
    params.active === undefined ? "all" : params.active ? "active" : "inactive";

  return useQuery({
    queryKey: ["billing", "taxes", "list", storeKey, activeKey],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<Tax[]> => {
      const res = await axios.get("/api/taxes", {
        params: {
          storeId: params.storeId ?? null,
          active:
            params.active === undefined ? undefined : String(params.active),
        },
      });
      return res.data.data;
    },
  });
}

/* -----------------------------
 * Create tax
 * ------------------------------*/
/**
 * The backend's own message, not err.message.
 *
 * The axios interceptor rejects the raw error, so err.message is only
 * "Request failed with status code 400". The text worth showing — such
 * as "Another active tax already applies to website checkout for this
 * store" — is on the response body.
 */
function apiMessage(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { error?: { message?: string } } } })
      ?.response?.data?.error?.message ?? fallback
  );
}

export function useCreateTax(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTaxInput) => {
      const res = await axios.post("/api/taxes", input);
      return res.data.data as Tax;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["billing", "taxes"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

/* -----------------------------
 * Update tax
 * ------------------------------*/
export function useUpdateTax(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { taxId: string; input: UpdateTaxInput }) => {
      const res = await axios.patch(`/api/taxes/${args.taxId}`, args.input);
      return res.data.data as Tax;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["billing", "taxes"] });
    },
  });
}

/* -----------------------------
 * Deactivate tax (DELETE)
 * ------------------------------*/
export function useDeactivateTax(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (taxId: string) => {
      const res = await axios.delete(`/api/taxes/${taxId}`);
      return res.data.data;
    },
    onSuccess: () => {
      toast.success("Tax deactivated");
      qc.invalidateQueries({ queryKey: ["billing", "taxes"] });
    },
    onError: (err) => toast.error(apiMessage(err, "Could not deactivate tax")),
  });
}

/* -----------------------------
 * Set default tax
 * ------------------------------*/
export function useSetDefaultTax(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (taxId: string) => {
      const res = await axios.post(`/api/taxes/${taxId}/default`);
      return res.data.data;
    },
    onSuccess: () => {
      toast.success("Default tax updated");
      qc.invalidateQueries({ queryKey: ["billing", "taxes"] });
    },
    onError: (err) =>
      toast.error(apiMessage(err, "Could not set the default tax")),
  });
}
