"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Switch } from "@/shared/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { Separator } from "@/shared/ui/separator";
import { toast } from "sonner";
import { TemplatePicker } from "./template-picker";
import { BrandingForm } from "./branding-form";
import { InvoicePreviewPane } from "./invoice-preview-pane";
import {
  useGetInvoiceBranding,
  useInvoiceTemplatePreviewHtml,
  useListInvoiceTemplates,
  useUpsertInvoiceBranding,
  useInvoiceTemplatePreviewPdf,
} from "../hooks/use-invoice-templates";
import {
  useGetInvoicingEnabled,
  useSetInvoicingEnabled,
} from "../hooks/use-invoicing-enabled";
import PageHeader from "@/shared/ui/page-header";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import InvoiceTemplateLogoUploader from "./invoice-template-logo-uploader";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";

export function InvoiceTemplateClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope(); // ✅ your store scope

  // Enterprise always has real invoicing — no flag needed, so the toggle
  // only makes sense (and only renders) for self-serve tiers.
  const { data: subscription, isLoading: subscriptionLoading } =
    useGetMySubscription(session, axios);
  const isEnterprise = isEnterprisePlan(subscription?.plan.name);

  const { data: invoicingEnabled = false, isLoading: invoicingLoading } =
    useGetInvoicingEnabled(session, axios);
  const setInvoicingEnabled = useSetInvoicingEnabled(session, axios);

  // Enterprise is always effectively "on"; self-serve reads the real flag.
  const invoicingActive = isEnterprise || invoicingEnabled;

  // Selected template override (optional). If null => backend resolves using branding/default.
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null
  );

  const { data: templates = [], isLoading: templatesLoading } =
    useListInvoiceTemplates(session, axios);

  const { data: branding, isLoading: brandingLoading } = useGetInvoiceBranding(
    activeStoreId,
    session,
    axios
  );

  // If branding has templateId and user hasn't selected one yet, keep UI aligned
  useEffect(() => {
    if (!branding) return;
    if (selectedTemplateId !== null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (branding.templateId) setSelectedTemplateId(branding.templateId);
  }, [branding, selectedTemplateId]);

  const previewQuery = useInvoiceTemplatePreviewHtml(
    { storeId: activeStoreId, templateId: selectedTemplateId },
    session,
    axios
  );

  const upsert = useUpsertInvoiceBranding(activeStoreId, session, axios);

  // Picking a template only previews it; this keeps it. Before, the pick
  // only stuck if the Branding tab was saved afterwards.
  const templateUnsaved =
    selectedTemplateId !== null &&
    selectedTemplateId !== (branding?.templateId ?? null);
  const saveTemplate = async () => {
    try {
      await upsert.mutateAsync({ templateId: selectedTemplateId });
      toast.success("Template saved");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't save the template",
      );
    }
  };

  const previewPdf = useInvoiceTemplatePreviewPdf(
    { storeId: activeStoreId, templateId: selectedTemplateId },
    session,
    axios
  );

  return (
    <section>
      <PageHeader
        title="Invoice Template"
      >
        {!subscriptionLoading && !isEnterprise && (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Enable invoicing</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="relative">
                  <Switch
                    checked={invoicingEnabled}
                    disabled={
                      invoicingLoading || setInvoicingEnabled.isPending
                    }
                    onCheckedChange={(checked) =>
                      setInvoicingEnabled.mutate(checked)
                    }
                  />
                  {!invoicingEnabled && (
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent className="w-72" side="bottom">
                Orders currently use simple &quot;Record payment&quot; with
                no invoice created. Turn this on to generate a real invoice
                for every order — useful if you want to share proper
                invoices with clients.
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </PageHeader>

      <div
        className={`grid grid-cols-1 gap-6 lg:grid-cols-2 ${
          invoicingActive ? "" : "pointer-events-none opacity-50"
        }`}
      >
        {/* LEFT: settings */}
        <div className="space-y-4">
          <Card className="p-4">
            <Tabs defaultValue="template">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="template">Template</TabsTrigger>
                <TabsTrigger value="branding">Branding</TabsTrigger>
              </TabsList>

              <TabsContent value="template" className="mt-4 space-y-4">
                <TemplatePicker
                  templates={templates}
                  loading={templatesLoading}
                  value={selectedTemplateId}
                  onChange={setSelectedTemplateId}
                />

                <Separator />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-muted-foreground">
                    {templateUnsaved
                      ? "Save to use this template on your invoices."
                      : "Preview updates automatically."}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => previewQuery.refetch()}
                      disabled={previewQuery.isFetching}
                    >
                      Refresh preview
                    </Button>
                    {templateUnsaved && (
                      <Button
                        onClick={saveTemplate}
                        disabled={upsert.isPending}
                      >
                        {upsert.isPending ? "Saving..." : "Save template"}
                      </Button>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="branding" className="mt-4 space-y-8">
                <BrandingForm
                  loading={brandingLoading}
                  initial={branding}
                  onSubmit={async (values) => {
                    await upsert.mutateAsync({
                      ...values,
                      templateId: selectedTemplateId,
                    });
                  }}
                  isSubmitting={upsert.isPending}
                />
                <InvoiceTemplateLogoUploader storeId={activeStoreId} />
                <Separator />
                {/* Bank accounts moved to their own settings page: they are
                    no longer an invoice concern — checkout, quotes, booking
                    deposits and Paystack payouts all read the same accounts. */}
                <div className="rounded-lg border p-4">
                  <div className="text-sm font-medium">Bank accounts</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    The accounts customers pay into are managed in one place,
                    and used across invoices, checkout and bookings.
                  </p>
                  <Link
                    href="/settings/bank-accounts"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    Manage bank accounts
                    <FiArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        {/* RIGHT: preview */}
        <InvoicePreviewPane
          html={previewQuery.data?.html ?? ""}
          loading={previewQuery.isLoading || previewQuery.isFetching}
          error={previewQuery.error?.message ?? null}
          onDownloadPdf={async () => {
            const data = await previewPdf.mutateAsync();
            window.open(data.pdfUrl, "_blank");
          }}
          downloading={previewPdf.isPending}
        />
      </div>
    </section>
  );
}
