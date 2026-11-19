"use client";

import { useSession } from "next-auth/react";
import { axiosInstance } from "../api/axios";
import { installAuthInterceptors, rememberSession } from "../api/auth-session";

/**
 * The shared axios instance, signed in as the current session.
 *
 * One set of interceptors serves every caller (see auth-session.ts). Each
 * render passes the latest session along, so calls made before a refresh
 * reaches the session still go out with the newest token.
 */
const useAxiosAuth = () => {
  const { data: session, update } = useSession();

  if (typeof window !== "undefined") {
    installAuthInterceptors();
    rememberSession(session ?? null, update);
  }

  return axiosInstance;
};

export default useAxiosAuth;
