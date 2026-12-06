"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetEmailSenderConfig } from "@/features/settings/email-config/hooks/use-email-sender-config";
import { Button } from "@/shared/ui/button";
import { useCreateCampaign } from "../../hooks/use-campaigns";
import {
  UNTITLED_SUBJECT,
  defaultSettings,
  newBlock,
  serializeContent,
} from "../content";

/**
 * New campaign: make a draft with a simple starting layout (picture,
 * words, button) and open it in the builder. Subject, audience and
 * timing are set on the campaign's page.
 */
export function NewCampaign() {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const config = useGetEmailSenderConfig(session, axios, activeStoreId);
  const create = useCreateCampaign(session, axios);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const ready = !!session && !!activeStoreId && !config.isLoading;

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const content = {
      version: 2 as const,
      // New emails start in the storefront's fonts.
      settings: {
        ...defaultSettings(config.data?.brandColor),
        font: "store" as const,
      },
      blocks: [newBlock("image"), newBlock("text"), newBlock("button")],
    };
    create
      .mutateAsync({
        storeId: activeStoreId!,
        templateType: "newsletter",
        audienceType: "all",
        subject: UNTITLED_SUBJECT,
        contentJson: serializeContent(content),
      })
      .then((c) => router.replace(`/marketing/campaigns/${c.id}/design`))
      .catch((err) => {
        started.current = false;
        setError(getApiErrorMessage(err) || "Couldn't start a campaign");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-24 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <Button
          variant="outline"
          onClick={() => router.push("/marketing/campaigns")}
        >
          Back to campaigns
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-24 text-muted-foreground">
      <Loader2 className="size-5 animate-spin" />
    </div>
  );
}
