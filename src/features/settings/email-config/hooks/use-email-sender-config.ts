// features/campaigns/hooks/use-email-sender-config.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  EmailSenderConfig,
  UpsertEmailSenderConfigInput,
} from "../types/email-sender-config.types";


export function useGetEmailSenderConfig(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
) {
  return useQuery({
    queryKey: ["email-sender-config", storeId],
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<EmailSenderConfig | null> => {
      const res = await axios.get("/api/email-config", {
        params: { storeId },
      });
      return res.data.data ?? null;
    },
  });
}

export function useUpsertEmailSenderConfig(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: UpsertEmailSenderConfigInput,
    ): Promise<EmailSenderConfig> => {
      const res = await axios.put("/api/email-config", payload, {
        params: { storeId },
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["email-sender-config", storeId] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}
