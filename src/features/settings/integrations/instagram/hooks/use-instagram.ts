import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";

const BASE = "/api/integrations/instagram";

export type InstagramAccount = {
  username: string | null;
  name: string | null;
  pictureUrl: string | null;
  /** needs_reconnect: Meta stopped accepting the sign-in. */
  status: "connected" | "needs_reconnect";
  connectedAt: string;
  connectedBy: string | null;
};

export type InstagramStatus = {
  /** Whether this company can connect Instagram yet. */
  available: boolean;
  account: InstagramAccount | null;
};

/** Accounts shared in one sign-in, to choose the store's from. */
export type InstagramChoice = {
  choice: string;
  accounts: Array<{ id: string; username: string | null }>;
};

type Completed =
  | { status: "connected"; account: InstagramAccount }
  | ({ status: "choose" } & InstagramChoice);

export const instagramKey = (storeId: string | undefined) => [
  "integrations",
  "instagram",
  storeId,
];

/** The store's Instagram account, and whether it can connect one. */
export function useInstagramStatus(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: instagramKey(storeId),
    enabled: Boolean(storeId && session?.backendTokens?.accessToken),
    staleTime: 60_000,
    // Not shown to someone who can't see Chats, so a refusal is final.
    retry: false,
    queryFn: async (): Promise<InstagramStatus> => {
      const res = await axios.get(`${BASE}/status`, { params: { storeId } });
      return res.data?.data as InstagramStatus;
    },
  });
}

/** Back from Meta's page without an account: the reason, in words. */
class NotSignedIn extends Error {}

// What Meta's page came back with, by way of the backend, in the address's
// hash: it never reaches a server or its logs.
function takeReturn(): URLSearchParams | null {
  const hash = window.location.hash.slice(1);
  if (!hash.startsWith("instagram=")) return null;
  // Gone from the address at once, so a reload or a shared link doesn't
  // carry it.
  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname + window.location.search,
  );
  return new URLSearchParams(hash);
}

/**
 * Connecting the store's Instagram: off to Meta's page, back here to
 * finish while signed in, and a choice when several accounts were shared.
 */
export function useConnectInstagram(storeId: string) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const signedIn = Boolean(session?.backendTokens?.accessToken);
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [choice, setChoice] = useState<InstagramChoice | null>(null);

  const refresh = () => {
    // Every store's: the sign-in carries its own store, which may not be
    // the one chosen here by now.
    void queryClient.invalidateQueries({
      queryKey: ["integrations", "instagram"],
    });
    void queryClient.invalidateQueries({ queryKey: ["inbox-counts"] });
  };

  const start = useMutation({
    mutationFn: async () => {
      setError(null);
      const res = await axios.get(`${BASE}/connect`, { params: { storeId } });
      return res.data?.data?.url as string;
    },
    onSuccess: (url) => window.location.assign(url),
    onError: (err) => setError(extractErrorMessage(err)),
  });

  const complete = useMutation({
    mutationFn: async (back: URLSearchParams) => {
      const code = back.get("code");
      const state = back.get("state");
      if (back.get("instagram") === "cancelled") {
        throw new NotSignedIn(
          "Nothing was connected: the sign-in on Meta's page was cancelled.",
        );
      }
      if (!code || !state) {
        throw new NotSignedIn(
          "Meta's sign-in didn't finish. Try connecting again.",
        );
      }
      const res = await axios.post(`${BASE}/complete`, { code, state });
      return res.data?.data as Completed;
    },
    onSuccess: (result) => {
      if (result.status === "choose") {
        setChoice({ choice: result.choice, accounts: result.accounts });
      } else {
        refresh();
      }
    },
    onError: (err) =>
      setError(
        err instanceof NotSignedIn ? err.message : extractErrorMessage(err),
      ),
  });

  const choose = useMutation({
    mutationFn: async (input: { choice: string; accountId: string }) => {
      await axios.post(`${BASE}/choose`, input);
    },
    onSuccess: refresh,
  });

  const { mutate: finish } = complete;
  useEffect(() => {
    if (!signedIn) return;
    // Once, as reading it takes it out of the address. After a tick: a
    // mutation started while React is still mounting the card (twice, in
    // development) never reports back that it finished.
    const timer = setTimeout(() => {
      const back = takeReturn();
      if (back) finish(back);
    });
    return () => clearTimeout(timer);
  }, [signedIn, finish]);

  // Back from Meta's page with the browser's Back button: the page is shown
  // again as it was left, so the button would go on saying "Opening Meta".
  const { reset: stay } = start;
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) stay();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [stay]);

  return {
    start,
    complete,
    choose,
    choice,
    closeChoice: () => setChoice(null),
    error,
    disconnect: () => axios.delete(BASE, { params: { storeId } }),
    refresh,
  };
}
