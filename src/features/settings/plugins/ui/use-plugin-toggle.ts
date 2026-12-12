"use client";

import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useSetPlugin } from "../hooks/use-plugins";
import type { PluginRow } from "../types/plugin.type";

/** Activate or deactivate a plugin, with the toast either way. */
export function usePluginToggle() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { mutate, isPending, variables } = useSetPlugin(session, axios);

  const setActive = (plugin: PluginRow, active: boolean, done?: () => void) =>
    mutate(
      { key: plugin.key, enabled: active },
      {
        onSuccess: () => {
          toast.success(
            `${plugin.label} ${active ? "activated" : "deactivated"}`,
          );
          done?.();
        },
        // The backend says why (e.g. "3 bundles are set up…").
        onError: (err) =>
          toast.error(
            getApiErrorMessage(err) ??
              `Couldn't ${active ? "activate" : "deactivate"} ${plugin.label}`,
          ),
      },
    );

  return {
    setActive,
    pendingKey: isPending ? variables?.key : undefined,
  };
}
