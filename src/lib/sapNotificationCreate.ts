import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };
export const CREATE_NOTIFICATION_TEMPLATE_KEY = 'sap_create_notification_working_payload';

export const CREATE_NOTIFICATION_SAMPLE_PAYLOAD = {
  ACTION: '', QMART: '', QMTXT: '', TPLNR: '', EQUNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '',
  MSAUS: '', DOWNTIME: '', QMNAM: '', PRIOK: '', USER_RESPONSIBLE: '', QMDAT: '', MZEIT: '', STRMN: '', LTRMN: '',
  DESSTTIME: '', DESENDTM: '', AUSVN: '', ENDMLFNDATE: '', ENDMLFENDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '',
  LONG_TEXT: '', EFFECT: '',
  ITEMS: [{ QLFDPOS: '', FETXT: '', OTGRP: '', OTEIL: '', FEGRP: '', FECOD: '', ITEM_CODE_TEXT: '', DAMAGE_CODE_TEXT: '' }],
  CAUSE: [{ CAUSETEXT: '', CAUSE_CODEGRP: '', CAUSE_CODE: '', CAUSE_CODE_TEXT: '', ITEM_SORT_NO: '' }],
  TASK: [{ TASK_SORT_NO: '', TASK_TEXT: '', TASK_CODEGRP: '', TASK_CODE: '', TASK_CODE_TEXT: '', TASK_STATUS: '' }],
  ACTIVITY: [{ ITEM_SORT_NO: '', ACTTEXT: '', ACT_CODEGRP: '', ACT_CODE: '', ACT_CODE_TEXT: '' }],
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const compactDate = (value: unknown) => String(value ?? '').trim().replace(/[^0-9]/g, '').slice(0, 8);
const compactTime = (value: unknown) => String(value ?? '').trim().replace(/[^0-9]/g, '').padEnd(6, '0').slice(0, 6);
const DATE_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN', 'ENDMLFNDATE']);
const TIME_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'STRMLFNTIME', 'ENDMLFNTIME', 'AUZTV']);

export const toSapDate = compactDate;
export const toSapTime = compactTime;

const formatLeaf = (key: string, value: unknown) => {
  const normalized = key.toUpperCase();
  if (DATE_KEYS.has(normalized)) return compactDate(value);
  if (TIME_KEYS.has(normalized)) return compactTime(value);
  return typeof value === 'string' ? value.trim() : value;
};

const matchingKey = (target: Record<string, unknown>, incomingKey: string) =>
  Object.keys(target).find(key => key.toLowerCase() === incomingKey.toLowerCase());

const overlayConfigured = (template: unknown, edits: unknown, key = ''): unknown => {
  if (Array.isArray(template)) {
    if (!Array.isArray(edits)) return clone(template);
    const rowTemplate = template[0];
    return edits.map(row => overlayConfigured(rowTemplate ?? {}, row));
  }
  if (template !== null && typeof template === 'object') {
    const result = clone(asRecord(template));
    const source = asRecord(edits);
    Object.entries(source).forEach(([incomingKey, value]) => {
      const configuredKey = matchingKey(result, incomingKey);
      if (!configuredKey) return;
      result[configuredKey] = overlayConfigured(result[configuredKey], value, configuredKey);
    });
    return result;
  }
  return formatLeaf(key, edits === undefined ? template : edits);
};

/** Overlay screen values on the active API's complete request template without adding or dropping keys. */
export const buildCreateNotificationPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  screenValues: unknown,
) => {
  const template = buildRequestBody(config) ?? clone(CREATE_NOTIFICATION_SAMPLE_PAYLOAD);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = asRecord(template);
  const configured = rootKey ? root[rootKey] : root;
  const incomingRoot = asRecord(screenValues);
  const incoming = rootKey && incomingRoot[rootKey] !== undefined ? incomingRoot[rootKey] : screenValues;
  const merged = overlayConfigured(configured, incoming);
  return rootKey ? { ...root, [rootKey]: merged } : merged as Record<string, unknown>;
};

/** Compatibility normalizer used by API Settings; it preserves the supplied shape. */
export const normalizeCreateNotificationPayload = (payload: unknown) => clone(payload ?? {});

export const saveCreateNotificationTemplate = (payload: unknown) => {
  localStorage.setItem(CREATE_NOTIFICATION_TEMPLATE_KEY, JSON.stringify(payload ?? {}));
};

export const loadCreateNotificationTemplate = (): Record<string, unknown> => {
  try {
    return asRecord(JSON.parse(localStorage.getItem(CREATE_NOTIFICATION_TEMPLATE_KEY) || '{}'));
  } catch {
    return {};
  }
};

const getRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

export const getSapCreateNotificationBusinessResult = (body: unknown) => {
  const rows = getRows(body);
  const failure = rows.find(row => String(row.STATUS || '').toUpperCase() === 'FALSE' || String(row.NUMBER || '') !== '' && String(row.NUMBER) !== '200');
  const success = rows.find(row => String(row.STATUS || '').toUpperCase() === 'TRUE' || String(row.NUMBER || '') === '200');
  const selected = failure || success || rows[0] || {};
  const message = String(selected.MESSAGE || selected.MSGTXT || '').trim();
  const number = String(selected.NOTIFICATION_NUMBER || '').trim() || message.match(/Notification\s+(\d+)/i)?.[1] || '';
  return {
    message,
    number,
    notificationStatus: String(selected.NOTIFICATION_STATUS || '').trim(),
    createdBy: String(selected.CREATED_BY || '').trim(),
    failed: Boolean(failure) || (!success && rows.length > 0),
    success: Boolean(success) && !failure,
    rows,
  };
};

export const extractCreatedNotificationNumber = (body: unknown) => getSapCreateNotificationBusinessResult(body).number;

export const callCreateNotification = async (config: SapApiConfig, payload: unknown): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateNotificationBusinessResult> }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const normalizedPayload = buildCreateNotificationPayload(writeConfig, payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return { ...result, business: getSapCreateNotificationBusinessResult(result.body) };
};