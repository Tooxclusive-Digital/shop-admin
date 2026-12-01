"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Card } from "@/shared/ui/card";
import { Label } from "@/shared/ui/label";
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
      toast.success("Quote branding saved");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save quote branding",
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quote branding"
      />

      <Card className="p-4 space-y-4 md:max-w-2xl">
        <p className="text-sm text-muted-foreground">
          Your logo, business details and brand colour come from{" "}
          <Link
            href="/settings/invoice-template"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Invoice template → Branding
          </Link>
          , and print on your quotes too.
        </p>

        <div className="space-y-2">
          <Label>Banner image</Label>
          <p className="text-xs text-muted-foreground">
            Replaces the small logo at the top of the quote PDF with a wide
            hero banner. Leave empty to use your invoice logo instead.
          </p>
          <CampaignImageUpload
            value={bannerUrl}
            onChange={setBannerUrl}
            label="Upload banner"
            aspectRatio="hero"
          />
        </div>

        <div className="space-y-2">
          <Label>Secondary payment method (optional)</Label>
          <p className="text-xs text-muted-foreground">
            E.g. PayPal, international transfer — shown alongside your bank
            details on the quote PDF.
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Input
              placeholder="Label, e.g. International payment"
              value={altLabel}
              onChange={(e) => setAltLabel(e.target.value)}
            />
            <Input
              placeholder="Value, e.g. yourstore (PayPal)"
              value={altValue}
              onChange={(e) => setAltValue(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Footer note (optional)</Label>
          <p className="text-xs text-muted-foreground">
            Shown at the bottom of the quote PDF, e.g. a tax disclaimer.
            Leave empty to use your invoice footer note instead.
          </p>
          <Textarea
            placeholder="e.g. Note: This is exclusive of all applicable taxes."
            value={footerNote}
            onChange={(e) => setFooterNote(e.target.value)}
            rows={3}
          />
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={upsert.isPending}>
            {upsert.isPending ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
