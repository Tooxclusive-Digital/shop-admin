"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
  SettingsLabel,
} from "@/shared/ui/settings-group";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { toast } from "sonner";
import { CampaignImageUpload } from "@/features/marketing/campaigns/ui/campaign-image-upload";
import {
  useGetQuoteBranding,
  useUpsertQuoteBranding,
} from "../hooks/use-quote-branding";
import type { QuoteBranding } from "../types/quote-branding.type";

export function QuoteBrandingForm() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const { data: branding, isLoading } = useGetQuoteBranding(
    activeStoreId,
    session,
    axios,
  );

  if (isLoading || authStatus === "loading") return <Loading />;

  // Remounts (via key) once branding finishes loading, so the form's local
  // state is seeded straight from data on first render — no effect needed
  // to sync it in after the fact.
  return (
    <QuoteBrandingFormInner
      key={activeStoreId ?? "company"}
      branding={branding ?? null}
      session={session}
      axios={axios}
      activeStoreId={activeStoreId}
    />
  );
}

function QuoteBrandingFormInner({
  branding,
  session,
  axios,
  activeStoreId,
}: {
  branding: QuoteBranding | null;
  session: ReturnType<typeof useSession>["data"];
  axios: ReturnType<typeof useAxiosAuth>;
  activeStoreId: string | null;
}) {
  const upsert = useUpsertQuoteBranding(activeStoreId, session, axios);

  const [bannerUrl, setBannerUrl] = useState<string | null>(
    branding?.bannerUrl ?? null,
  );
  const [altLabel, setAltLabel] = useState(
    branding?.altPaymentMethod?.label ?? "",
  );
  const [altValue, setAltValue] = useState(
    branding?.altPaymentMethod?.value ?? "",
  );
  const [footerNote, setFooterNote] = useState(branding?.footerNote ?? "");

  const saved = useDone();
  const handleSave = async () => {
    try {
      await upsert.mutateAsync({
        bannerUrl,
        altPaymentMethod:
          altLabel.trim() || altValue.trim()
            ? { label: altLabel.trim(), value: altValue.trim() }
            : null,
        footerNote: footerNote.trim() || null,
      });
      saved.show();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save quote branding",
      );
    }
  };

  return (
    <div className={SETTINGS_WIDTH}>
      <PageHeader title="Quote branding" />

      <div className="mt-6 space-y-9 pb-6">
        <SettingsGroup
          title="Banner"
          description="A wide picture across the top of the quote, in place of your small logo."
        >
          <div className="col-span-full grid gap-2">
            <CampaignImageUpload
              value={bannerUrl}
              onChange={setBannerUrl}
              label="Upload banner"
              aspectRatio="hero"
            />
            <SettingsHint>
              Leave it empty to use your invoice logo. Your logo, business
              details and brand colour come from{" "}
              <Link
                href="/settings/invoice-template"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Invoice template
              </Link>
              , and print on quotes too.
            </SettingsHint>
          </div>
        </SettingsGroup>

        <SettingsGroup
          title="Another way to pay"
          description="Optional. Shown beside your bank details, such as PayPal or an international transfer."
        >
          <div className="grid gap-2">
            <SettingsLabel htmlFor="alt-label">Name</SettingsLabel>
            <Input
              id="alt-label"
              placeholder="International payment"
              value={altLabel}
              onChange={(e) => setAltLabel(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <SettingsLabel htmlFor="alt-value">Details</SettingsLabel>
            <Input
              id="alt-value"
              placeholder="yourstore (PayPal)"
              value={altValue}
              onChange={(e) => setAltValue(e.target.value)}
            />
          </div>
        </SettingsGroup>

        <SettingsGroup
          title="Footer note"
          description="Optional. The last lines of the quote, such as a note about tax."
        >
          <div className="col-span-full grid gap-2">
            <Textarea
              aria-label="Footer note"
              placeholder="Prices don't include tax."
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              rows={3}
            />
            <SettingsHint>
              Leave it empty to use your invoice footer note.
            </SettingsHint>
          </div>
        </SettingsGroup>
      </div>

      <FormActionBar>
        <Button
          onClick={handleSave}
          isLoading={upsert.isPending}
          busyLabel="Saving"
          doneLabel="Saved"
          isDone={saved.isDone}
        >
          Save changes
        </Button>
      </FormActionBar>
    </div>
  );
}
