"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { SectionHeading } from "@/shared/ui/section-heading";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useAudienceCount, useUpdateCampaign } from "../hooks/use-campaigns";
import type { AudienceType, Campaign } from "../types/campaign.types";

import { UNTITLED_SUBJECT as UNTITLED } from "../email-builder/content";

/**
 * Subject, preview text and who it goes to, for a campaign that hasn't
 * gone out yet. Shows how many people that is, which is also the credits
 * it will use.
 */
export function CampaignDetailsForm({ campaign }: { campaign: Campaign }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const update = useUpdateCampaign(session, axios);

  const [subject, setSubject] = useState(
    campaign.subject === UNTITLED ? "" : campaign.subject,
  );
  const [previewText, setPreviewText] = useState(campaign.previewText ?? "");
  const [audienceType, setAudienceType] = useState<AudienceType>(
    campaign.audienceType,
  );

  const audience = useAudienceCount(session, axios, {
    storeId: campaign.storeId,
    audienceType,
  });

  const dirty =
    (subject.trim() || UNTITLED) !== campaign.subject ||
    previewText.trim() !== (campaign.previewText ?? "") ||
    audienceType !== campaign.audienceType;

  const save = async () => {
    try {
      await update.mutateAsync({
        id: campaign.id,
        subject: subject.trim() || UNTITLED,
        previewText: previewText.trim() || null,
        audienceType,
      });
      toast.success("Saved");
    } catch (err) {
      toast.error(getApiErrorMessage(err) || "Couldn't save");
    }
  };

  return (
    <div className="space-y-4 rounded-lg border p-5">
      <SectionHeading>Email details</SectionHeading>

      <div className="space-y-1.5">
        <Label htmlFor="campaign-subject">Subject</Label>
        <Input
          id="campaign-subject"
          value={subject}
          maxLength={150}
          placeholder="What people see in their inbox"
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="campaign-preview-text">Preview text</Label>
        <Input
          id="campaign-preview-text"
          value={previewText}
          maxLength={150}
          placeholder="The line shown after the subject in most inboxes"
          onChange={(e) => setPreviewText(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Send to</Label>
        <Select
          value={audienceType}
          onValueChange={(v) => setAudienceType(v as AudienceType)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              Everyone (customers and subscribers)
            </SelectItem>
            <SelectItem value="customers">
              Customers who agreed to marketing
            </SelectItem>
            <SelectItem value="subscribers">Subscribers only</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {audience.data === undefined
            ? "Counting…"
            : audience.data === 0
              ? "Nobody yet: no subscribers or customers who agreed to marketing emails."
              : `${audience.data.toLocaleString()} people · ${audience.data.toLocaleString()} credits to send`}
        </p>
      </div>

      {dirty && (
        <div className="flex justify-end">
          <Button
            onClick={save}
            isLoading={update.isPending}
            disabled={update.isPending}
          >
            Save
          </Button>
        </div>
      )}
    </div>
  );
}
