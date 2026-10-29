import { AxiosInstance } from "axios";
import type {
  Activity,
  AssignableUser,
  Board,
  BoardFilters,
  BulkDealsInput,
  BulkDealsResult,
  Collaborator,
  CreateDealInput,
  CustomerMatch,
  DealCard,
  DealDetail,
  DealListFilters,
  DealListPage,
  DealProductInput,
  FollowUpFilters,
  FollowUpPage,
  LoggableType,
  MoveDealInput,
  OutcomeType,
  Pipeline,
  RemovedStage,
  Stage,
  StageTrigger,
  StageType,
  TimelineCounts,
  TimelineTab,
  UpdateDealInput,
  WebsiteLeads,
} from "../types/pipeline.type";

// ---------------- Pipeline ----------------

export async function fetchPipeline(
  axios: AxiosInstance,
  storeId: string,
  pipelineId?: string | null,
): Promise<Pipeline> {
  const res = await axios.get("/api/pipeline", {
    params: { storeId, ...(pipelineId ? { pipelineId } : {}) },
  });
  return res.data.data;
}

export async function createPipelineApi(
  axios: AxiosInstance,
  payload: {
    storeId: string;
    name: string;
    templateKey?: string;
    copyFromPipelineId?: string;
  },
): Promise<Pipeline> {
  const res = await axios.post("/api/pipeline/pipelines", payload);
  return res.data.data;
}

export async function renamePipelineApi(
  axios: AxiosInstance,
  pipelineId: string,
  name: string,
): Promise<Pipeline> {
  const res = await axios.patch(`/api/pipeline/pipelines/${pipelineId}`, {
    name,
  });
  return res.data.data;
}

export async function reorderPipelinesApi(
  axios: AxiosInstance,
  storeId: string,
  pipelineIds: string[],
): Promise<Pipeline> {
  const res = await axios.put("/api/pipeline/pipelines/order", {
    storeId,
    pipelineIds,
  });
  return res.data.data;
}

export async function archivePipelineApi(
  axios: AxiosInstance,
  pipelineId: string,
): Promise<Pipeline> {
  const res = await axios.delete(`/api/pipeline/pipelines/${pipelineId}`);
  return res.data.data;
}

export async function setWebsiteLeadsApi(
  axios: AxiosInstance,
  payload: WebsiteLeads & { storeId: string },
): Promise<WebsiteLeads> {
  const res = await axios.put("/api/pipeline/website-leads", payload);
  return res.data.data;
}

export async function applyTemplateApi(
  axios: AxiosInstance,
  pipelineId: string,
  payload: {
    templateKey: string;
    moves: { fromStageId: string; toStageName: string }[];
  },
): Promise<Pipeline> {
  const res = await axios.post(
    `/api/pipeline/pipelines/${pipelineId}/apply-template`,
    payload,
  );
  return res.data.data;
}

export async function fetchRemovedStages(
  axios: AxiosInstance,
  pipelineId: string,
): Promise<RemovedStage[]> {
  const res = await axios.get(
    `/api/pipeline/pipelines/${pipelineId}/removed-stages`,
  );
  return res.data.data;
}

export async function setupPipelineApi(
  axios: AxiosInstance,
  storeId: string,
  templateKey: string,
): Promise<Pipeline> {
  const res = await axios.post("/api/pipeline/setup", {
    storeId,
    templateKey,
  });
  return res.data.data;
}

export type StagePatch = {
  name?: string;
  type?: StageType;
  trigger?: StageTrigger | null;
  followUpDays?: number | null;
  followUpOnNeededBy?: boolean;
  winProbability?: number;
};

export async function createStageApi(
  axios: AxiosInstance,
  payload: StagePatch & {
    pipelineId: string;
    name: string;
    type: StageType;
    afterStageId?: string;
    beforeStageId?: string;
  },
): Promise<Stage[]> {
  const res = await axios.post("/api/pipeline/stages", payload);
  return res.data.data;
}

export async function updateStageApi(
  axios: AxiosInstance,
  stageId: string,
  payload: StagePatch,
): Promise<Stage[]> {
  const res = await axios.patch(`/api/pipeline/stages/${stageId}`, payload);
  return res.data.data;
}

export async function reorderStagesApi(
  axios: AxiosInstance,
  pipelineId: string,
  stageIds: string[],
): Promise<Stage[]> {
  const res = await axios.put("/api/pipeline/stages/order", {
    pipelineId,
    stageIds,
  });
  return res.data.data;
}

/** Removes a stage; one with deals moves them to `moveDealsTo` first. */
export async function archiveStageApi(
  axios: AxiosInstance,
  stageId: string,
  moveDealsTo?: string,
): Promise<Stage[]> {
  const res = await axios.delete(`/api/pipeline/stages/${stageId}`, {
    params: moveDealsTo ? { moveDealsTo } : undefined,
  });
  return res.data.data;
}

export async function restoreStageApi(
  axios: AxiosInstance,
  stageId: string,
): Promise<Stage[]> {
  const res = await axios.post(`/api/pipeline/stages/${stageId}/restore`);
  return res.data.data;
}

// ---------------- Board ----------------

export async function fetchBoard(
  axios: AxiosInstance,
  filters: BoardFilters,
): Promise<Board> {
  const res = await axios.get("/api/deals/board", { params: filters });
  return res.data.data;
}

export async function fetchColumnPage(
  axios: AxiosInstance,
  filters: BoardFilters & {
    /** A stage's column, or the archived one. */
    stageId?: string;
    archived?: boolean;
    offset: number;
    limit?: number;
  },
): Promise<{ deals: DealCard[]; hasMore: boolean }> {
  const res = await axios.get("/api/deals/column", { params: filters });
  return res.data.data;
}

export async function fetchDealList(
  axios: AxiosInstance,
  filters: DealListFilters & { offset: number; limit?: number },
): Promise<DealListPage> {
  const res = await axios.get("/api/deals/list", { params: filters });
  return res.data.data;
}

export async function bulkDealsApi(
  axios: AxiosInstance,
  payload: BulkDealsInput,
): Promise<BulkDealsResult> {
  const res = await axios.post("/api/deals/bulk", payload);
  return res.data.data;
}

export async function fetchCustomerMatch(
  axios: AxiosInstance,
  storeId: string,
  phone: string,
): Promise<CustomerMatch> {
  const res = await axios.get("/api/deals/customer-match", {
    params: { storeId, phone },
  });
  return res.data.data;
}

export async function fetchAssignableUsers(
  axios: AxiosInstance,
  storeId: string,
): Promise<AssignableUser[]> {
  const res = await axios.get("/api/deals/assignable-users", {
    params: { storeId },
  });
  return res.data.data;
}

// ---------------- Deals ----------------

export async function createDealApi(
  axios: AxiosInstance,
  payload: CreateDealInput,
): Promise<DealDetail> {
  const res = await axios.post("/api/deals", payload);
  return res.data.data;
}

export async function fetchDeal(
  axios: AxiosInstance,
  dealId: string,
): Promise<DealDetail> {
  const res = await axios.get(`/api/deals/${dealId}`);
  return res.data.data;
}

export async function updateDealApi(
  axios: AxiosInstance,
  dealId: string,
  payload: UpdateDealInput,
): Promise<DealDetail> {
  const res = await axios.patch(`/api/deals/${dealId}`, payload);
  return res.data.data;
}

export async function moveDealApi(
  axios: AxiosInstance,
  dealId: string,
  payload: MoveDealInput,
): Promise<{ moveId: string | null; version: number }> {
  const res = await axios.post(`/api/deals/${dealId}/move`, payload);
  return res.data.data;
}

export async function undoMoveApi(
  axios: AxiosInstance,
  dealId: string,
  moveId: string,
): Promise<{ version: number }> {
  const res = await axios.post(`/api/deals/${dealId}/undo-move`, { moveId });
  return res.data.data;
}

export async function archiveDealApi(
  axios: AxiosInstance,
  dealId: string,
  version?: number,
): Promise<DealDetail> {
  const res = await axios.post(`/api/deals/${dealId}/archive`, { version });
  return res.data.data;
}

export async function restoreDealApi(
  axios: AxiosInstance,
  dealId: string,
  nextFollowUpOn?: string | null,
): Promise<DealDetail> {
  const res = await axios.post(`/api/deals/${dealId}/restore`, {
    nextFollowUpOn,
  });
  return res.data.data;
}

export async function snoozeDealApi(
  axios: AxiosInstance,
  dealId: string,
  dueOn: string,
  version?: number,
): Promise<{ version: number; nextFollowUpAt: string | null }> {
  const res = await axios.post(`/api/deals/${dealId}/snooze`, {
    dueOn,
    version,
  });
  return res.data.data;
}

// ---------------- Products ----------------

export async function replaceDealProductsApi(
  axios: AxiosInstance,
  dealId: string,
  version: number,
  items: DealProductInput[],
): Promise<{ version: number }> {
  const res = await axios.put(`/api/deals/${dealId}/products`, {
    version,
    items,
  });
  return res.data.data;
}

export async function refreshDealPricesApi(
  axios: AxiosInstance,
  dealId: string,
  version: number,
): Promise<{ version: number; changed: number }> {
  const res = await axios.post(`/api/deals/${dealId}/products/refresh-prices`, {
    version,
  });
  return res.data.data;
}

// ---------------- Timeline ----------------

export async function fetchActivities(
  axios: AxiosInstance,
  dealId: string,
  tab: TimelineTab,
  before?: string,
): Promise<{
  activities: Activity[];
  hasMore: boolean;
  /** With the first page only. */
  counts?: TimelineCounts;
}> {
  const res = await axios.get(`/api/deals/${dealId}/activities`, {
    params: {
      ...(tab !== "timeline" ? { tab } : {}),
      ...(before ? { before } : {}),
    },
  });
  return res.data.data;
}

export type NewActivity = {
  type: LoggableType;
  body?: string | null;
  dueOn?: string | null;
  /** Follow-ups: who it's for, when not the owner. */
  assignedToUserId?: string | null;
  attachments?: { key: string; name: string; contentType: string }[];
};

export async function createActivityApi(
  axios: AxiosInstance,
  dealId: string,
  payload: NewActivity,
): Promise<{ id: string; version: number }> {
  const res = await axios.post(`/api/deals/${dealId}/activities`, payload);
  return res.data.data;
}

/**
 * Sends a file straight to S3 through a presigned PUT and returns what
 * the timeline entry needs to point at it. Private: the deal page reads
 * it back through a short-lived signed link.
 */
export async function uploadDealAttachment(
  axios: AxiosInstance,
  dealId: string,
  file: File,
): Promise<{ key: string; name: string; contentType: string }> {
  const contentType = file.type || "application/octet-stream";
  const res = await axios.post(`/api/deals/${dealId}/attachments/upload-url`, {
    fileName: file.name || "screenshot.png",
    contentType,
    size: file.size,
  });
  const { key, uploadUrl } = res.data.data as {
    key: string;
    uploadUrl: string;
  };

  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });
  if (!put.ok) throw new Error(`${file.name || "The file"} didn't upload`);

  return { key, name: file.name || "Screenshot", contentType };
}

export type FollowUpDone = {
  next?: { dueOn: string; body?: string | null } | null;
  /** What happened, logged on the deal. */
  outcome?: { type: OutcomeType; body: string } | null;
};

export async function completeFollowUpApi(
  axios: AxiosInstance,
  dealId: string,
  activityId: string,
  done: FollowUpDone = {},
) {
  const res = await axios.post(
    `/api/deals/${dealId}/follow-ups/${activityId}/complete`,
    {
      next: done.next ?? undefined,
      outcome: done.outcome ?? undefined,
    },
  );
  return res.data.data as { version: number; nextFollowUpAt: string | null };
}

export async function snoozeFollowUpApi(
  axios: AxiosInstance,
  dealId: string,
  activityId: string,
  dueOn: string,
) {
  const res = await axios.post(
    `/api/deals/${dealId}/follow-ups/${activityId}/snooze`,
    { dueOn },
  );
  return res.data.data as { version: number; nextFollowUpAt: string | null };
}

// ---------------- Follow-ups ----------------

export async function fetchFollowUps(
  axios: AxiosInstance,
  filters: FollowUpFilters & { offset: number; limit?: number },
): Promise<FollowUpPage> {
  const res = await axios.get("/api/follow-ups", { params: filters });
  return res.data.data;
}

/** Yours due today, overdue included, in one store. */
export async function fetchFollowUpsDueCount(
  axios: AxiosInstance,
  storeId: string,
): Promise<number> {
  const res = await axios.get("/api/follow-ups/due-count", {
    params: { storeId },
  });
  return Number(res.data.data?.due ?? 0);
}

// ---------------- People on a deal ----------------

export async function addCollaboratorApi(
  axios: AxiosInstance,
  dealId: string,
  userId: string,
) {
  const res = await axios.post(`/api/deals/${dealId}/collaborators`, {
    userId,
  });
  return res.data.data as Collaborator[];
}

export async function removeCollaboratorApi(
  axios: AxiosInstance,
  dealId: string,
  userId: string,
) {
  await axios.delete(`/api/deals/${dealId}/collaborators/${userId}`);
}

// ---------------- Quotes from a deal ----------------

export type DealQuoteInput = {
  /** Needed when the customer has no email on file. */
  customerEmail?: string;
  customerName?: string;
};

/** A quote for the deal's customer and products, linked to the deal. */
/** One of the customer's quotes that could be added to the deal. */
export type AttachableQuote = {
  id: string;
  quoteNumber: string | null;
  status: string;
  /** Kobo. */
  totalMinor: number;
  currency: string;
  sentAt: string | null;
  createdAt: string;
  /** The stage the deal would move to, for a quote already further on. */
  moveTo: string | null;
};

export async function fetchAttachableQuotes(
  axios: AxiosInstance,
  dealId: string,
): Promise<AttachableQuote[]> {
  const res = await axios.get(`/api/deals/${dealId}/quotes/attachable`);
  return res.data.data.quotes;
}

export async function attachDealQuoteApi(
  axios: AxiosInstance,
  dealId: string,
  quoteId: string,
): Promise<{ quoteId: string; movedTo: string | null }> {
  const res = await axios.post(`/api/deals/${dealId}/quotes/attach`, {
    quoteId,
  });
  return res.data.data;
}

/** From a quote's page: deals it could join, and pipelines to open one in. */
export type QuoteDealOptions = {
  quoteId: string;
  /** Set when the quote is on a deal already. */
  dealId: string | null;
  deals: {
    id: string;
    title: string;
    stageName: string;
    /** Kobo. */
    valueMinor: number;
    currency: string;
    ownerName: string | null;
    /** The stage the deal would move to, for a quote already further on. */
    moveTo: string | null;
  }[];
  pipelines: { id: string; name: string; moveTo: string | null }[];
};

export async function fetchQuoteDealOptions(
  axios: AxiosInstance,
  quoteId: string,
): Promise<QuoteDealOptions> {
  const res = await axios.get(`/api/deals/quote-options/${quoteId}`);
  return res.data.data;
}

export async function newDealFromQuoteApi(
  axios: AxiosInstance,
  quoteId: string,
  payload: { pipelineId?: string; ownerUserId?: string },
): Promise<{ dealId: string; movedTo: string | null }> {
  const res = await axios.post(`/api/deals/from-quote/${quoteId}`, payload);
  return res.data.data;
}

/** Something a person logged on a deal, for the team's activity page. */
export type TeamActivity = {
  /** A ticked-off follow-up's id ends ":done". */
  id: string;
  type:
    | "note"
    | "call"
    | "whatsapp"
    | "instagram"
    | "email"
    | "visit"
    | "follow_up";
  /** Logged, or a follow-up set or ticked off. */
  event: "logged" | "set" | "done";
  body: string | null;
  occurredAt: string;
  /** Follow-ups: the day it's for. */
  dueAt: string | null;
  /** A follow-up closed when the deal moved on. */
  cancelled: boolean;
  attachments: number;
  deal: { id: string; title: string; stageName: string };
  customerName: string;
  person: { id: string; name: string; isYou: boolean };
};

export type TeamActivityFilters = {
  storeId: string;
  personId?: string;
  type?: TeamActivity["type"];
  period?: "today" | "this_week" | "last_week" | "this_month";
};

export async function fetchTeamActivity(
  axios: AxiosInstance,
  filters: TeamActivityFilters,
  offset: number,
): Promise<{ activities: TeamActivity[]; hasMore: boolean }> {
  const res = await axios.get("/api/follow-ups/activity", {
    params: { ...filters, offset, limit: 50 },
  });
  return res.data.data;
}

export async function createDealQuoteApi(
  axios: AxiosInstance,
  dealId: string,
  payload: DealQuoteInput,
): Promise<{ quoteId: string }> {
  const res = await axios.post(`/api/deals/${dealId}/quotes`, payload);
  return res.data.data;
}
