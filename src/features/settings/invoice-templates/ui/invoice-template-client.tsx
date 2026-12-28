"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { cn } from "@/lib/utils";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { SwitchRow } from "@/shared/ui/settings-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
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
  const saved = useDone();
  const saveTemplate = async () => {
    try {
      await upsert.mutateAsync({ templateId: selectedTemplateId });
      saved.show();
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
      <PageHeader title="Invoice template" />

      {!subscriptionLoading && !isEnterprise && (
        <div className="mt-6 mb-9 border-t pt-5">
          <SwitchRow
            label="Make an invoice for every order"
            description={
              <>
                Off, orders use a simple &ldquo;Record payment&rdquo; and no
                invoice is made. Turn it on if you share invoices with
                customers.
              </>
            }
            checked={invoicingEnabled}
            disabled={invoicingLoading || setInvoicingEnabled.isPending}
            onCheckedChange={(checked) => setInvoicingEnabled.mutate(checked)}
          />
        </div>
      )}

      <div
        className={cn(
          "grid grid-cols-1 gap-x-12 gap-y-9 lg:grid-cols-2",
          !invoicingActive && "pointer-events-none opacity-50",
        )}
      >
        {/* LEFT: settings */}
        <Tabs defaultValue="template" className="mt-0 min-w-0 gap-6">
          <TabsList>
            <TabsTrigger value="template">Template</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
          </TabsList>

          <TabsContent value="template">
            <TemplatePicker
              templates={templates}
              loading={templatesLoading}
              value={selectedTemplateId}
              onChange={setSelectedTemplateId}
            />

            {(templateUnsaved || saved.isDone) && (
              <FormActionBar>
                <Button
                  onClick={saveTemplate}
                  isLoading={upsert.isPending}
                  busyLabel="Saving"
                  doneLabel="Saved"
                  isDone={saved.isDone}
                >
                  Save template
                </Button>
                <span className="text-sm text-muted-foreground">
                  Save to use this template on your invoices.
                </span>
              </FormActionBar>
            )}
          </TabsContent>

          <TabsContent value="branding" className="space-y-9">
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
            {/* Below the form, which it isn't part of: it saves by itself.
                The space under it clears the form's own save bar. */}
            <div className="pb-20 md:pb-16">
              <InvoiceTemplateLogoUploader
                storeId={activeStoreId}
                initialLogoUrl={branding?.logoUrl ?? undefined}
              />
            </div>
          </TabsContent>
        </Tabs>

        {/* RIGHT: preview */}
        <InvoicePreviewPane
          html={previewQuery.data?.html ?? ""}
          loading={previewQuery.isLoading || previewQuery.isFetching}
          error={previewQuery.error?.message ?? null}
          onRefresh={() => previewQuery.refetch()}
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
