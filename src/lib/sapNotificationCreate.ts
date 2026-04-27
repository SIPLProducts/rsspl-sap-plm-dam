import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_NOTIFICATION_TEMPLATE_KEY = 'sap_create_notification_working_payload';

export const CREATE_NOTIFICATION_SAMPLE_PAYLOAD = {
  QMART: 'M1',
  QMTXT: 'Sample Test',
  TPLNR: '1710-SPA-SAC-PLAR3-CLR2',
  EQUNR: '217100054',
  INGRP: '920',
  IWERK: '1710',
  GEWRK: '10000191',
  SWERK: '1710',
  MSAUS: 'X',
  QMNAM: 'Sandeep',
  PRIOK: '1',
  QMDAT: new Date().toISOString().slice(0, 10),
  MZEIT: new Date().toTimeString().slice(0, 8),
  STRMN: new Date().toISOString().slice(0, 10),
  LTRMN: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  AUSVN: new Date().toISOString().slice(0, 10),
  AUZTV: new Date().toTimeString().slice(0, 8),
  ITEMS: [{ QLFDPOS: '0001', FETXT: 'Test 1', OTGRP: 'YB-PMME1', OTEIL: 'ME02', FEGRP: 'YB-PMME1', FECOD: 'ME02' }],
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

const cleanValue = (value: unknown): unknown => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(cleanValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cleanValue(item)]));
  }
  return value;
};

export const normalizeCreateNotificationPayload = (payload: unknown) => {
  const source = clonePayload(payload);
  const unwrapped = source.CHANGE && typeof source.CHANGE === 'object'
    ? { ...(source.CHANGE as Record<string, unknown>) }
    : source;
  delete unwrapped.CHANGE;
  delete unwrapped.QMNUM;

  const normalized = cleanValue({ ...CREATE_NOTIFICATION_SAMPLE_PAYLOAD, ...unwrapped }) as Record<string, unknown>;
  delete normalized.CHANGE;
  delete normalized.QMNUM;
  normalized.ITEMS = Array.isArray(unwrapped.ITEMS) ? cleanValue(unwrapped.ITEMS) : cleanValue(CREATE_NOTIFICATION_SAMPLE_PAYLOAD.ITEMS);
  return normalized;
};

export const saveCreateNotificationTemplate = (payload: unknown) => {
  localStorage.setItem(CREATE_NOTIFICATION_TEMPLATE_KEY, JSON.stringify(normalizeCreateNotificationPayload(payload)));
};

export const loadCreateNotificationTemplate = () => {
  try {
    const raw = localStorage.getItem(CREATE_NOTIFICATION_TEMPLATE_KEY);
    return raw ? normalizeCreateNotificationPayload(JSON.parse(raw)) : normalizeCreateNotificationPayload(CREATE_NOTIFICATION_SAMPLE_PAYLOAD);
  } catch {
    return normalizeCreateNotificationPayload(CREATE_NOTIFICATION_SAMPLE_PAYLOAD);
  }
};

const getRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

export const getSapCreateNotificationBusinessResult = (body: unknown) => {
  const rows = getRows(body);
  const messages = rows.map(row => String(row.MSGTXT || '').trim()).filter(Boolean);
  const createdMessage = messages.find(message => /notification\s+\d+\s+created successfully/i.test(message));
  const errorMessage = messages.find(message => /data is not available|no data found|not available|internal error|error|failed|rejected/i.test(message));
  const falseRow = rows.find(row => String(row.STATUS || '').toUpperCase() === 'FALSE');
  const trueRow = rows.find(row => String(row.STATUS || '').toUpperCase() === 'TRUE' || String(row.NUMBER || '').trim() === '200');
  const message = createdMessage || errorMessage || messages[0] || '';

  return {
    message,
    failed: !!falseRow || !!errorMessage || (!createdMessage && !trueRow),
    success: !!createdMessage || (!!trueRow && !errorMessage && !falseRow),
  };
};

export const extractCreatedNotificationNumber = (body: unknown) => {
  const message = getRows(body).map(row => String(row.MSGTXT || '').trim()).find(item => /created successfully/i.test(item)) || '';
  return message.match(/Notification\s+(\d+)/i)?.[1] || '';
};

export const callCreateNotification = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateNotificationBusinessResult> }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const normalizedPayload = normalizeCreateNotificationPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return { ...result, business: getSapCreateNotificationBusinessResult(result.body) };
};