import { AxiosInstance } from "axios";
import type {
  ActInput,
  ActResult,
  AutomationsBoard,
  Channel,
  LogEntry,
  Moved,
  OpenedItem,
  Preview,
  RuleConfig,
  RuleKey,
  RuleMode,
  WaitingItem,
} from "../types/automations.type";

const BASE = "/api/automations";

/** The backend takes this many at once. */
const ACT_MAX = 50;

export async function fetchAutomations(
  axios: AxiosInstance,
  storeId: string,
  person: string | null,
): Promise<AutomationsBoard> {
  const res = await axios.get(BASE, {
    params: { storeId, ...(person ? { person } : {}) },
  });
  return res.data.data;
}

export async function fetchAutomationsWaiting(
  axios: AxiosInstance,
  storeId: string,
): Promise<number> {
  const res = await axios.get(`${BASE}/waiting`, { params: { storeId } });
  return res.data.data.count;
}

export async function fetchAutomationsHistory(
  axios: AxiosInstance,
  storeId: string,
): Promise<LogEntry[]> {
  const res = await axios.get(`${BASE}/history`, { params: { storeId } });
  return res.data.data;
}

export async function fetchWaitingItems(
  axios: AxiosInstance,
  storeId: string,
  rule: RuleKey,
  person: string | null,
): Promise<WaitingItem[]> {
  const res = await axios.get(`${BASE}/${rule}/items`, {
    params: { storeId, ...(person ? { person } : {}) },
  });
  return res.data.data;
}

export async function fetchOpenedItem(
  axios: AxiosInstance,
  storeId: string,
  rule: RuleKey,
  id: string,
  channel: Channel | null,
): Promise<OpenedItem> {
  const res = await axios.get(`${BASE}/${rule}/items/${id}`, {
    params: { storeId, ...(channel ? { channel } : {}) },
  });
  return res.data.data;
}

/** Does one thing to one item or many, in as many goes as it takes. */
export async function actOnItems(
  axios: AxiosInstance,
  rule: RuleKey,
  input: ActInput,
): Promise<ActResult> {
  const all: ActResult = { done: [], failed: [] };
  for (let i = 0; i < input.items.length; i += ACT_MAX) {
    const res = await axios.post(`${BASE}/${rule}/act`, {
      ...input,
      items: input.items.slice(i, i + ACT_MAX),
    });
    const result: ActResult = res.data.data;
    all.done.push(...result.done);
    all.failed.push(...result.failed);
  }
  return all;
}

export async function undoSkipApi(
  axios: AxiosInstance,
  storeId: string,
  ids: string[],
): Promise<void> {
  await axios.post(`${BASE}/undo-skip`, { storeId, ids });
}

export async function shareOutApi(
  axios: AxiosInstance,
  rule: RuleKey,
  storeId: string,
  people: string[],
): Promise<{ moved: Moved[]; failed: { message: string }[] }> {
  const res = await axios.post(`${BASE}/${rule}/share-out`, {
    storeId,
    people,
  });
  return res.data.data;
}

export async function undoShareOutApi(
  axios: AxiosInstance,
  storeId: string,
  moved: Moved[],
): Promise<void> {
  await axios.post(`${BASE}/share-out/undo`, { storeId, moved });
}

export async function previewSettingApi(
  axios: AxiosInstance,
  rule: RuleKey,
  payload: { storeId: string; mode?: RuleMode; config?: RuleConfig },
): Promise<Preview> {
  const res = await axios.post(`${BASE}/${rule}/preview`, payload);
  return res.data.data;
}

export async function saveSettingApi(
  axios: AxiosInstance,
  rule: RuleKey,
  payload: { storeId: string; mode?: RuleMode; config?: RuleConfig },
): Promise<{ mode: RuleMode; config: RuleConfig }> {
  const res = await axios.patch(`${BASE}/${rule}`, payload);
  return res.data.data;
}

export async function saveCustomerPhoneApi(
  axios: AxiosInstance,
  customerId: string,
  phone: string,
): Promise<void> {
  await axios.patch(`/api/admin/customers/${customerId}`, { phone });
}
