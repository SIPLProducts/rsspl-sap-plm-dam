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
const compactTime = (value: unknown) => {
  const digits = String(value ?? '').trim().replace(/[^0-9]/g, '');
  return digits ? digits.padEnd(6, '0').slice(0, 6) : '';
};
const DATE_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN', 'ENDMLFNDATE', 'ENDMLFENDATE']);
const TIME_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'DESSENDTM', 'STRMLFNTIME', 'ENDMLFNTIME', 'AUZTV']);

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

/** Never choose a FETCH/F4 endpoint just because it shares the Create URL. */
export const selectCreateNotificationConfig = (configs: SapApiConfig[]) => configs.find(config =>
  config.status === 'Active' && config.method.toUpperCase() === 'POST' && /^create\s+notification$/i.test(config.name.trim()),
);

export const validateCreateNotificationPayload = (config: Pick<SapApiConfig, 'method' | 'bodyRootKey'>, payload: unknown) => {
  const root = asRecord(payload);
  const body = config.bodyRootKey ? asRecord(root[config.bodyRootKey]) : root;
  const value = (key: string) => body[matchingKey(body, key) || key];
  if (config.method.toUpperCase() !== 'POST' || matchingKey(root, 'CHANGE') || matchingKey(body, 'CHANGE') || String(value('QMNUM') ?? '').trim()) {
    return 'Create Notification must use POST without a CHANGE wrapper or an existing notification number.';
  }
  if (value('ACTION') !== undefined && String(value('ACTION')).toUpperCase() !== 'CREATE') {
    return 'The selected request is a lookup, not a notification creation request.';
  }
  return '';
};

const getRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

export const getSapCreateNotificationBusinessResult = (body: unknown) => {
  const rows = getRows(body);
  const read = (row: Record<string, unknown>, key: string) => row[matchingKey(row, key) || key];
  const messageOf = (row: Record<string, unknown>) => String(read(row, 'MESSAGE') || read(row, 'MSGTXT') || '').trim();
  const failure = rows.find(row => String(read(row, 'STATUS') ?? '').toUpperCase() === 'FALSE'
    || String(read(row, 'NUMBER') ?? '') !== '' && String(read(row, 'NUMBER')) !== '200'
    || /updated successfully|\berror\b|\bfailed\b|not found|not available|rejected/i.test(messageOf(row))
    || Boolean(read(row, 'error')));
  const success = rows.find(row => (String(read(row, 'STATUS') ?? '').toUpperCase() === 'TRUE' || String(read(row, 'NUMBER') ?? '') === '200')
    && !read(row, 'FETCH_TYPE') && !read(row, 'groups')
    && (String(read(row, 'NOTIFICATION_NUMBER') ?? '').trim() || /Notification\s+\d+.*created successfully/i.test(messageOf(row))));
  const selected = failure || success || rows[0] || {};
  const message = messageOf(selected) || String(read(selected, 'error') || '').trim();
  const number = String(read(selected, 'NOTIFICATION_NUMBER') ?? '').trim() || message.match(/Notification\s+(\d+)/i)?.[1] || '';
  const confirmed = Boolean(success) && !failure && /^\d+$/.test(number) && /[1-9]/.test(number);
  return {
    message,
    number,
    notificationStatus: String(read(selected, 'NOTIFICATION_STATUS') || '').trim(),
    createdBy: String(read(selected, 'CREATED_BY') || '').trim(),
    failed: Boolean(failure),
    success: confirmed,
    unconfirmed: !confirmed && !failure,
    rows,
  };
};

export const extractCreatedNotificationNumber = (body: unknown) => getSapCreateNotificationBusinessResult(body).number;

export const callCreateNotification = async (config: SapApiConfig, payload: unknown): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateNotificationBusinessResult> }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const normalizedPayload = buildCreateNotificationPayload(writeConfig, payload);
  const validation = validateCreateNotificationPayload(config, normalizedPayload);
  if (validation) throw new Error(validation);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return { ...result, business: getSapCreateNotificationBusinessResult(result.body) };
};