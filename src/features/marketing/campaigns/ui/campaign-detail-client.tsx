// features/campaigns/components/campaign-detail-client.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { useDone } from "@/shared/hooks/use-done";
import { Button } from "@/shared/ui/button";
import { SectionHeading } from "@/shared/ui/section-heading";
import { format, parseISO, isValid } from "date-fns";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useGetCampaign,
  useSendCampaign,
  useSendTestCampaign,
  useDeleteCampaign,
  useDownloadReportPdf,
  useDownloadReportCsv,
  useScheduleCampaign,
  useUnscheduleCampaign,
} from "../hooks/use-campaigns";
import { ScheduleCampaign } from "./schedule-campaign";
import {
  CampaignDetailsForm,
  useCampaignDetails,
} from "./campaign-details-form";
import { SendCampaignDialog, type SendPlan } from "./send-campaign-dialog";
import { useGetCreditBalance } from "@/features/marketing/credits/hooks/use-credits";
import type { Campaign } from "../types/campaign.types";
import { Input } from "@/shared/ui/input";
import { DeleteCampaignAlert } from "./delete-campaign-alert";
import { AlertTriangle, Download, Pencil } from "lucide-react";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  contentProblems,
  parseContent,
  UNTITLED_SUBJECT,
} from "../email-builder/content";
import { useEmailPreview } from "../email-builder/use-email-builder";
import { PreviewFrame } from "../email-builder/ui/preview-frame";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { getCampaignStatusVariant } from "@/shared/lib/status-variants";

const AUDIENCE_LABEL: Record<string, string> = {
  all: "Everyone (customers + subscribers)",
  customers: "Customers only",
  subscribers: "Subscribers only",
};

type Props = {
  campaignId: string;
};

export default function CampaignDetailClient({ campaignId }: Props) {
  const axios = useAxiosAuth();
  const { data: session, status: authStatus } = useSession();

  const {
    data: campaign,
    isLoading,
    isError,
    error,
  } = useGetCampaign(session, axios, campaignId);

  if (isLoading || authStatus === "loading") return <Loading />;

  if (isError || !campaign) {
    return (
      <div className="p-4 text-sm text-destructive">
        Error loading campaign: {(error as Error)?.message ?? "Unknown error"}
      </div>
    );
  }

  return <CampaignDetail key={campaign.id} campaign={campaign} />;
}

function CampaignDetail({ campaign }: { campaign: Campaign }) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const router = useRouter();

  const [testEmail, setTestEmail] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  // Sending, or booking a time, waits for a yes in a dialog.
  const [plan, setPlan] = useState<SendPlan | null>(null);

  const details = useCampaignDetails(campaign);
  const credits = useGetCreditBalance(session, axios);
  const sendCampaign = useSendCampaign(session, axios);
  const sendTest = useSendTestCampaign(session, axios);
  const testSent = useDone();
  const deleteCampaign = useDeleteCampaign(session, axios);
  const scheduleCampaign = useScheduleCampaign(session, axios);
  const unscheduleCampaign = useUnscheduleCampaign(session, axios);
  const downloadPdf = useDownloadReportPdf(session, axios);
  const downloadCsv = useDownloadReportCsv(session, axios);
  const [isDownloading, setIsDownloading] = useState(false);

  const content = useMemo(
    () => parseContent(campaign.contentJson),
    [campaign.contentJson],
  );
  const preview = useEmailPreview(
    campaign.storeId,
    content,
    { subject: campaign.subject, previewText: campaign.previewText },
    true,
  );

  const openedPeople = campaign.uniqueOpenCount ?? campaign.openCount;
  const clickedPeople = campaign.uniqueClickCount ?? campaign.clickCount;

  const isDraft = campaign.status === "draft";
  const isSent = campaign.status === "sent";
  const canSend =
    campaign.status === "draft" || campaign.status === "scheduled";
  const problems = canSend ? contentProblems(content) : [];

  const formattedDate = (iso: string | null) => {
    if (!iso) return "—";
    const d = parseISO(iso);
    return isValid(d) ? format(d, "MMM d, yyyy · h:mm a") : iso;
  };

  // ── Send now, or schedule: after the dialog's yes ─────────
  const sending =
    details.saving || sendCampaign.isPending || scheduleCampaign.isPending;

  const confirmSend = async (p: SendPlan) => {
    try {
      // What the form shows is what goes out.
      if (details.dirty) await details.save();
      if (p.kind === "now") {
        const result = await sendCampaign.mutateAsync(campaign.id);
        toast.success(
          `Campaign sent to ${result.sentCount.toLocaleString()} recipients`,
        );
      } else {
        await scheduleCampaign.mutateAsync({
          id: campaign.id,
          scheduledAt: p.at,
        });
        toast.success("Campaign scheduled");
      }
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          p.kind === "now"
            ? "Failed to send campaign"
            : "Failed to schedule campaign",
        ),
      );
    } finally {
      setPlan(null);
    }
  };

  const handleUnschedule = async () => {
    try {
      await unscheduleCampaign.mutateAsync(campaign.id);
      toast.success("Campaign unscheduled");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to unschedule campaign",
      );
    }
  };

  // ── Send test ────────────────────────────────────────────
  const handleSendTest = async () => {
    if (!testEmail) return;
    try {
      await sendTest.mutateAsync({ id: campaign.id, toEmail: testEmail });
      testSent.show();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send test");
    }
  };

  // ── Download report ──────────────────────────────────────
  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const result = await downloadPdf.mutateAsync(campaign.id);
      window.open(result.pdfUrl, "_blank");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate report",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadCsv = async () => {
    setIsDownloading(true);
    try {
      const result = await downloadCsv.mutateAsync(campaign.id);
      const blob = new Blob([result.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate report",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────
  // features/campaigns/components/campaign-detail-client.tsx
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteCampaign.mutateAsync(campaign.id);
      toast.success("Campaign deleted");
      router.push("/marketing/campaigns"); // ← this unmounts the component
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete campaign",
      );
      setIsDeleting(false); // ← only reset if it fails
    }
  };

  return (
    <section className="space-y-4">
      <BackButton href="/marketing/campaigns" label="Back to campaigns" />

      <PageHeader title={campaign.subject}>
        <Badge variant={getCampaignStatusVariant(campaign.status)}>
          {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
        </Badge>

        {canSend && (
          <Button
            variant="outline"
            onClick={() =>
              router.push(`/marketing/campaigns/${campaign.id}/design`)
            }
          >
            <Pencil className="size-4" />
            Edit email
          </Button>
        )}

        {canSend && (
          <Button
            onClick={() => setPlan({ kind: "now" })}
            disabled={sending}
            isLoading={sendCampaign.isPending}
          >
            {sendCampaign.isPending ? "Sending..." : "Send now"}
          </Button>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ── LEFT — details + stats + actions ── */}
        <div className="lg:col-span-2 space-y-4">
          {/* Before sending: what's missing from the email. */}
          {problems.length > 0 && (
            <div className="space-y-2 rounded-lg bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
              <p className="flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4" />
                Check the email before sending
              </p>
              <ul className="list-disc space-y-0.5 pl-6">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          {canSend && <CampaignDetailsForm details={details} />}

          {/* Campaign details */}
          <div className="rounded-lg border p-5 space-y-4">
            <SectionHeading>Campaign details</SectionHeading>
            <div className="divide-y text-sm">
              {/* Editable above until it goes out. */}
              {!canSend && (
                <>
                  <div className="flex justify-between py-2.5">
                    <span className="text-muted-foreground">Subject</span>
                    <span className="font-medium">{campaign.subject}</span>
                  </div>
                  {campaign.previewText && (
                    <div className="flex justify-between py-2.5">
                      <span className="text-muted-foreground">
                        Preview text
                      </span>
                      <span className="font-medium text-right max-w-xs">
                        {campaign.previewText}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between py-2.5">
                    <span className="text-muted-foreground">Audience</span>
                    <span className="font-medium">
                      {AUDIENCE_LABEL[campaign.audienceType] ??
                        campaign.audienceType}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={getCampaignStatusVariant(campaign.status)}>
                  {campaign.status.charAt(0).toUpperCase() +
                    campaign.status.slice(1)}
                </Badge>
              </div>
              {campaign.scheduledAt && (
                <div className="flex justify-between py-2.5">
                  <span className="text-muted-foreground">Scheduled for</span>
                  <span className="font-medium">
                    {formattedDate(campaign.scheduledAt)}
                  </span>
                </div>
              )}
              {campaign.sentAt && (
                <div className="flex justify-between py-2.5">
                  <span className="text-muted-foreground">Sent at</span>
                  <span className="font-medium">
                    {formattedDate(campaign.sentAt)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">
                  {formattedDate(campaign.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Stats — only show if sent */}
          {isSent && (
            <div className="rounded-lg border p-5 space-y-4">
              <div className="flex items-center justify-between">
                <SectionHeading>Campaign stats</SectionHeading>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isDownloading}
                      isLoading={isDownloading}
                    >
                      <Download className="size-4" />
                      Download report
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handleDownloadPdf}>
                      Download as PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleDownloadCsv}>
                      Download as CSV
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard
                  label="Sent"
                  value={campaign.sentCount.toLocaleString()}
                />
                {/* Rates count people: one person opening three
                    times is one open. Total events sit underneath. */}
                <StatCard
                  label="Open rate"
                  value={rate(openedPeople, campaign.sentCount)}
                  sub={`${openedPeople.toLocaleString()} people · ${campaign.openCount.toLocaleString()} opens`}
                />
                <StatCard
                  label="Click rate"
                  value={rate(clickedPeople, campaign.sentCount)}
                  sub={`${clickedPeople.toLocaleString()} people · ${campaign.clickCount.toLocaleString()} clicks`}
                />
                <StatCard
                  label="Unsubscribed"
                  value={campaign.unsubscribeCount.toLocaleString()}
                  sub={
                    campaign.sentCount > 0
                      ? `${Math.round((campaign.unsubscribeCount / campaign.sentCount) * 100)}%`
                      : undefined
                  }
                />
              </div>
            </div>
          )}

          {/* Schedule — only for draft/scheduled */}
          {canSend && (
            <ScheduleCampaign
              scheduledAt={campaign.scheduledAt}
              isScheduled={campaign.status === "scheduled"}
              onSchedule={async (at) => setPlan({ kind: "schedule", at })}
              onUnschedule={handleUnschedule}
              isPending={
                scheduleCampaign.isPending || unscheduleCampaign.isPending
              }
            />
          )}

          {/* Send test — only for draft/scheduled */}
          {canSend && (
            <div className="rounded-lg border p-5 space-y-4">
              <SectionHeading>Send test email</SectionHeading>
              <p className="text-sm text-muted-foreground">
                Send a preview to yourself before sending to your full audience.
              </p>
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendTest}
                  disabled={!testEmail}
                  isLoading={sendTest.isPending}
                  busyLabel="Sending"
                  doneLabel="Sent"
                  isDone={testSent.isDone}
                >
                  Send test
                </Button>
              </div>
            </div>
          )}

          {/* Danger zone — only for drafts */}

          {isDraft && (
            <div className="rounded-lg border border-destructive/30 p-5 space-y-3">
              <SectionHeading>Danger zone</SectionHeading>
              <p className="text-sm text-muted-foreground">
                Permanently delete this draft campaign. This cannot be undone.
              </p>
              <DeleteCampaignAlert
                onConfirm={handleDelete}
                isLoading={isDeleting}
              />
            </div>
          )}
        </div>

        {/* ── RIGHT — preview ── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="rounded-lg border p-4 space-y-3">
            <p className="text-sm font-medium">Email preview</p>
            {/* Full height: the page scrolls, not the preview. */}
            <div className="rounded-md bg-muted/40 p-2">
              <PreviewFrame
                html={preview.data?.html}
                mobile
                isLoading={preview.isFetching}
                error={
                  preview.isError ? getApiErrorMessage(preview.error) : null
                }
                missingProducts={
                  canSend ? (preview.data?.missingProducts.length ?? 0) : 0
                }
              />
            </div>
          </div>
        </div>
      </div>

      {canSend && (
        <SendCampaignDialog
          plan={plan}
          onClose={() => setPlan(null)}
          onConfirm={confirmSend}
          pending={sending}
          subject={details.finalSubject}
          untitled={details.finalSubject === UNTITLED_SUBJECT}
          audienceLabel={
            AUDIENCE_LABEL[details.audienceType] ?? details.audienceType
          }
          people={details.people}
          credits={credits.data?.balance}
          unsaved={details.dirty}
          problems={problems}
        />
      )}
    </section>
  );
}

// One decimal below 10%, where rounding would hide the difference
// between 1.0% and 1.6%.
function rate(count: number, sent: number) {
  if (sent <= 0) return "—";
  const pct = (count / sent) * 100;
  return `${pct < 10 ? pct.toFixed(1) : Math.round(pct)}%`;
}

// ── Stat card ────────────────────────────────────────────────
function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg bg-muted/40 p-4 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
