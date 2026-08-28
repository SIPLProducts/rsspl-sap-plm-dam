// Live SAP Create Notification (POST /dam/notification/notification?sap-client=300)
// The DAM create API expects lowercase header keys, a lowercase `items` array
// and compact SAP formats (dates YYYYMMDD, times HHMMSS).

import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_NOTIFICATION_TEMPLATE_KEY = 'sap_create_notification_working_payload';

/** Header (non-item) keys in the exact order the SAP API documents them. */
export const CREATE_NOTIFICATION_HEADER_KEYS = [
  'qmart', 'qmtxt', 'tplnr', 'equnr', 'ingrp', 'iwerk', 'gewrk', 'swerk', 'msaus',
  'qmnam', 'priok', 'qmdat', 'mzeit', 'strmn', 'ltrmn', 'ausvn', 'auztv',
] as const;

/** Item keys — FEGRP / FECOD stay uppercase exactly as SAP expects them. */
export const CREATE_NOTIFICATION_ITEM_KEYS = ['qlfdpos', 'fetxt', 'otgrp', 'oteil', 'FEGRP', 'FECOD'] as const;

const DATE_KEYS = new Set(['qmdat', 'strmn', 'ltrmn', 'ausvn']);
const TIME_KEYS = new Set(['mzeit', 'auztv']);

/** Sample body used by the API Settings "Test API" tab. */
export const CREATE_NOTIFICATION_SAMPLE_PAYLOAD = {
  qmart: 'M1',
  qmtxt: 'test',
  tplnr: 'SIPL-1239',
  equnr: '',
  ingrp: '',
  iwerk: '',
  gewrk: 'MECH01',
  swerk: '1083',
  msaus: '1',
  qmnam: 'USER01',
  priok: '1',
  qmdat: '20260827',
  mzeit: '103000',
  strmn: '20260828',
  ltrmn: '20260830',
  ausvn: '20260828',
  auztv: '080000',
  items: [{ qlfdpos: '1', fetxt: 'SIPL', otgrp: '', oteil: '', FEGRP: '', FECOD: '' }],
};

/** SAP DATS — accepts 2026-08-27, 27/08/2026 already normalized upstream, or 20260827. */
export const toSapDate = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const compact = raw.replace(/[^0-9]/g, '');
  if (/^0+$/.test(compact)) return '';
  return compact.length >= 8 ? compact.slice(0, 8) : compact;
};

/** SAP TIMS — 10:30:00 -> 103000. */
export const toSapTime = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const compact = raw.replace(/[^0-9]/g, '');
  if (!compact) return '';
  return compact.padEnd(6, '0').slice(0, 6);
};

const lowerKeyMap = (source: Record<string, unknown>): Record<string, unknown> => {
  const map: Record<string, unknown> = {};
  Object.entries(source).forEach(([key, value]) => {
    map[key.toLowerCase()] = value;
  });
  return map;
};

const clean = (value: unknown): string => String(value ?? '').trim();

const normalizeItem = (raw: unknown, index: number): Record<string, string> => {
  const source = lowerKeyMap(raw && typeof raw === 'object' ? raw as Record<string, unknown> : {});
  const position = clean(source.qlfdpos).replace(/^0+/, '') || String(index + 1);
  return {
    qlfdpos: position,
    fetxt: clean(source.fetxt),
    otgrp: clean(source.otgrp),
    oteil: clean(source.oteil),
    FEGRP: clean(source.fegrp),
    FECOD: clean(source.fecod),
  };
};

/**
 * Accepts form/template data in any casing (QMART or qmart, ITEMS or items)
 * and returns the exact body contract the SAP create API expects.
 */
export const normalizeCreateNotificationPayload = (payload: unknown) => {
  const root = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
  const unwrappedRaw = root.CHANGE && typeof root.CHANGE === 'object'
    ? root.CHANGE as Record<string, unknown>
    : root;
  const source = lowerKeyMap(unwrappedRaw);

  const body: Record<string, unknown> = {};
  CREATE_NOTIFICATION_HEADER_KEYS.forEach((key) => {
    const value = source[key];
    if (DATE_KEYS.has(key)) body[key] = toSapDate(value);
    else if (TIME_KEYS.has(key)) body[key] = toSapTime(value);
    else body[key] = clean(value);
  });

  const rawItems = Array.isArray(source.items) ? source.items : [];
  body.items = rawItems.length > 0 ? rawItems.map(normalizeItem) : [normalizeItem({}, 0)];
  return body;
};

export const saveCreateNotificationTemplate = (payload: unknown) => {
  localStorage.setItem(CREATE_NOTIFICATION_TEMPLATE_KEY, JSON.stringify(normalizeCreateNotificationPayload(payload)));
};

export const loadCreateNotificationTemplate = (): Record<string, unknown> => {
  try {
    const raw = localStorage.getItem(CREATE_NOTIFICATION_TEMPLATE_KEY);
    return raw ? normalizeCreateNotificationPayload(JSON.parse(raw)) : {};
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
