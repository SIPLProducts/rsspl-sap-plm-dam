import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_TASK_LIST_TEMPLATE_KEY = 'sap_create_task_list_working_payload';

export const CREATE_TASK_LIST_SAMPLE_PAYLOAD = {
  PLNTY: 'A',
  PLNAL: '1',
  VERWE: '4',
  WERKS: '1710',
  STATU: '4',
  KTEXT: 'TESTREE',
  STRAT: 'EAM_02',
  SLWBEZ: '300',
  ARBPL: 'RES-0100',
};

const TASK_LIST_FIELDS = ['PLNTY', 'PLNAL', 'VERWE', 'WERKS', 'STATU', 'KTEXT', 'STRAT', 'SLWBEZ', 'ARBPL'] as const;

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown) => String(value ?? '').trim();

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const getSapRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

export const normalizeCreateTaskListPayload = (payload: unknown) => {
  const source = asRecord(payload);
  const normalized: Record<string, string> = { ...CREATE_TASK_LIST_SAMPLE_PAYLOAD };

  TASK_LIST_FIELDS.forEach((key) => {
    const value = source[key];
    normalized[key] = value === undefined || value === null || text(value) === ''
      ? CREATE_TASK_LIST_SAMPLE_PAYLOAD[key]
      : text(value);
  });

  return normalized;
};

export const saveCreateTaskListTemplate = (payload: unknown) => {
  localStorage.setItem(CREATE_TASK_LIST_TEMPLATE_KEY, JSON.stringify(normalizeCreateTaskListPayload(payload)));
};

export const loadCreateTaskListTemplate = () => {
  try {
    const raw = localStorage.getItem(CREATE_TASK_LIST_TEMPLATE_KEY);
    return raw ? normalizeCreateTaskListPayload(JSON.parse(raw)) : normalizeCreateTaskListPayload(CREATE_TASK_LIST_SAMPLE_PAYLOAD);
  } catch {
    return normalizeCreateTaskListPayload(CREATE_TASK_LIST_SAMPLE_PAYLOAD);
  }
};

export const getSapCreateTaskListBusinessResult = (body: unknown) => {
  const rows = getSapRows(body);
  const messages = rows.map(row => String(row.MSGTXT || '').trim()).filter(Boolean);
  const successRow = rows.find(row => String(row.STATUS || '').toUpperCase() === 'TRUE' || String(row.NUMBER || '').trim() === '200');
  const createdMessage = messages.find(message => /general\s+task\s+list\s+\d+\s+created successfully/i.test(message));
  const errorMessage = messages.find(message => /data is not available|no data found|not available|internal error|error|failed|rejected/i.test(message));
  const first = rows[0] || {};
  const message = createdMessage || errorMessage || messages[0] || String(parseSapBody(body) || '').replace(/^"|"$/g, '').trim();
  const status = String(successRow?.STATUS || first.STATUS || '').toUpperCase();
  const number = String(successRow?.NUMBER || first.NUMBER || '').trim();

  return {
    message,
    number,
    failed: status === 'FALSE' || !!errorMessage || (!createdMessage && !successRow),
    success: !errorMessage && (!!createdMessage || status === 'TRUE' || number === '200'),
  };
};

export const extractCreatedTaskListNumber = (body: unknown) => {
  const message = getSapRows(body).map(row => String(row.MSGTXT || '').trim()).find(item => /created successfully/i.test(item)) || String(parseSapBody(body) || '').trim();
  return message.match(/general\s+task\s+list\s+(\d+)/i)?.[1] || '';
};

export const callCreateTaskList = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateTaskListBusinessResult> }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const normalizedPayload = normalizeCreateTaskListPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return { ...result, business: getSapCreateTaskListBusinessResult(result.body) };
};
