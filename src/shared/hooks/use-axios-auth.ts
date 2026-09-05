"use client";

import { signOut, useSession } from "next-auth/react";
import { useEffect } from "react";
import { useRefreshToken } from "./use-refresh-token";
import { axiosInstance } from "../api/axios";

/** The backend's wording when an impersonation grant is no longer live
 *  (PrimaryGuard.assertGrantStillLive). Matched exactly so an ordinary
 *  403 — a missing permission — is left alone. */
const SUPPORT_SESSION_ENDED = "This support session is no longer active.";

const useAxiosAuth = () => {
  const { data: session } = useSession();
  const refreshToken = useRefreshToken();

  useEffect(() => {
    const requestIntercept = axiosInstance.interceptors.request.use(
      (config) => {
        if (!config.headers["Authorization"]) {
          config.headers["Authorization"] =
            `Bearer ${session?.backendTokens?.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    const responseIntercept = axiosInstance.interceptors.response.use(
      (response) => response,
      async (error) => {
        const prevRequest = error?.config;

        const status = error?.response?.status;

        // A support session that was revoked or expired answers 403 with
        // this exact message. It cannot recover — no refresh will revive
        // a grant the merchant ended — so the only honest response is to
        // end the session here too, rather than leave the operator in a
        // dashboard where every request fails silently.
        //
        // Matched on the message, not the status: 403 is also an ordinary
        // "you lack this permission", which must stay a normal error.
        const message = error?.response?.data?.error?.message;
        if (status === 403 && message === SUPPORT_SESSION_ENDED) {
          await signOut({ callbackUrl: "/?reason=support_session_ended" });
          return Promise.reject(error);
        }

        // Handle refresh flow
        if (status === 401 && !prevRequest?.sent) {
          prevRequest.sent = true;

          try {
            await refreshToken();
            prevRequest.headers["Authorization"] =
              `Bearer ${session?.backendTokens?.accessToken}`;
            return axiosInstance(prevRequest);
          } catch (refreshErr) {
            return Promise.reject(refreshErr);
          }
        }

        return Promise.reject(error);
      },
    );

    return () => {
      axiosInstance.interceptors.request.eject(requestIntercept);
      axiosInstance.interceptors.response.eject(responseIntercept);
    };
  }, [session, refreshToken]);

  return axiosInstance;
};

export default useAxiosAuth;
