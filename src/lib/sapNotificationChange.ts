import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const stripSapLeadingZeros = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  return raw.replace(/^0+/, '') || raw;
};

export const extractSapRows = (payload: unknown): Record<string, unknown>[] => {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  const dObj = obj.d as Record<string, unknown> | undefined;
  if (dObj && Array.isArray(dObj.results)) return dObj.results as Record<string, unknown>[];
  if (Array.isArray(obj.results)) return obj.results as Record<string, unknown>[];
  if (Array.isArray(obj.value)) return obj.value as Record<string, unknown>[];
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (dObj && typeof dObj === 'object') return [dObj];
  return [];
};

export const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

export const getSapBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').replace(/^"|"$/g, '').trim();
  const status = String(obj.STATUS || '').toUpperCase();

  return {
    message,
    failed: status === 'FALSE' || /data is not available|no data found|not available|error|failed/i.test(message),
  };
};

const extractSapCookieHeader = (headers: Record<string, unknown> = {}): string => {
  const rawSetCookie = headers['set-cookie'] || headers['Set-Cookie'];
  if (!rawSetCookie) return '';
  return (Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)])
    .map((cookie) => String(cookie).split(';')[0].trim())
    .filter(Boolean)
    .join('; ');
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

/** Header (non-item) keys in the exact order the SAP change API documents them. */
export const CHANGE_NOTIFICATION_HEADER_KEYS = [
  'qmart', 'qmtxt', 'tplnr', 'equnr', 'ingrp', 'iwerk', 'gewrk', 'swerk', 'msaus',
  'qmnam', 'priok', 'qmdat', 'mzeit', 'strmn', 'ltrmn', 'ausvn', 'auztv',
] as const;

const DATE_KEYS = new Set(['qmdat', 'strmn', 'ltrmn', 'ausvn']);
const TIME_KEYS = new Set(['mzeit', 'auztv']);

const clean = (value: unknown): string => String(value ?? '').trim();

const toSapDate = (value: unknown): string => {
  const compact = clean(value).replace(/[^0-9]/g, '');
  if (!compact || /^0+$/.test(compact)) return '';
  return compact.slice(0, 8);
};

const toSapTime = (value: unknown): string => {
  const compact = clean(value).replace(/[^0-9]/g, '');
  if (!compact) return '';
  return compact.padEnd(6, '0').slice(0, 6);
};

const lowerKeyMap = (source: Record<string, unknown>): Record<string, unknown> => {
  const map: Record<string, unknown> = {};
  Object.entries(source).forEach(([key, value]) => { map[key.toLowerCase()] = value; });
  return map;
};

const normalizeItem = (raw: unknown, index: number): Record<string, string> => {
  const source = lowerKeyMap(raw && typeof raw === 'object' ? raw as Record<string, unknown> : {});
  return {
    qlfdpos: clean(source.qlfdpos).replace(/^0+/, '') || String(index + 1),
    fetxt: clean(source.fetxt),
    otgrp: clean(source.otgrp),
    oteil: clean(source.oteil),
    FEGRP: clean(source.fegrp),
    FECOD: clean(source.fecod),
  };
};

/**
 * Accepts change data in any casing (QMART or qmart, ITEMS or items) and returns
 * the exact PUT body contract the live SAP change API expects:
 * { CHANGE: { QMNUM, qmart..., items: [...] } }
 */
export const normalizeChangeNotificationPayload = (payload: unknown) => {
  const root = clonePayload(payload);
  const rawChange = root.CHANGE && typeof root.CHANGE === 'object'
    ? root.CHANGE as Record<string, unknown>
    : root;
  const source = lowerKeyMap(rawChange);

  const change: Record<string, unknown> = {};
  change.QMNUM = stripSapLeadingZeros(source.qmnum);

  CHANGE_NOTIFICATION_HEADER_KEYS.forEach((key) => {
    const value = source[key];
    if (DATE_KEYS.has(key)) change[key] = toSapDate(value);
    else if (TIME_KEYS.has(key)) change[key] = toSapTime(value);
    else if (key === 'msaus') {
      const raw = clean(value).toUpperCase();
      change[key] = raw === 'X' || raw === '1' || raw === 'TRUE' ? '1' : '';
    } else change[key] = clean(value);
  });

  const rawItems = Array.isArray(source.items) ? source.items : [];
  change.items = rawItems.length > 0 ? rawItems.map(normalizeItem) : [normalizeItem({}, 0)];

  return { CHANGE: change };
};


const buildChangeAttempts = (payload: unknown) => {
  const variants = [{ label: 'CHANGE payload', body: normalizeChangeNotificationPayload(payload) }];

  const seen = new Set<string>();
  return variants.filter((attempt) => {
    const key = JSON.stringify(attempt.body);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const callChangeNotification = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapBusinessResult>; attemptLabel: string; attempts: string[] }> => {
  const method = (config.method || 'PUT').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;

  try {
    const csrfResult = await callSapViaProxy({ ...writeConfig, method: 'GET' });
    const csrfToken = csrfResult.headers?.['x-csrf-token'] || csrfResult.headers?.['X-CSRF-Token'] || '';
    const csrfCookie = extractSapCookieHeader(csrfResult.headers as Record<string, unknown>);
    if (csrfToken) (writeConfig as any)._csrfToken = csrfToken;
    if (csrfCookie) (writeConfig as any)._csrfCookie = csrfCookie;
  } catch (error) {
    console.warn('Could not fetch SAP CSRF token for Change Notification:', error);
  }

  let lastResult: SapProxyResult | null = null;
  let lastBusiness = getSapBusinessResult('');
  const attempts: string[] = [];

  for (const attempt of buildChangeAttempts(payload)) {
    attempts.push(attempt.label);
    const result = await callSapViaProxy(writeConfig, attempt.body);
    const business = getSapBusinessResult(result.body);
    lastResult = result;
    lastBusiness = business;
    if (result.status >= 200 && result.status < 300 && !business.failed) {
      return { ...result, business, attemptLabel: attempt.label, attempts };
    }
    if (!/data is not available|no data found|not available/i.test(business.message)) {
      return { ...result, business, attemptLabel: attempt.label, attempts };
    }
  }

  return {
    ...(lastResult || { status: 500, headers: {}, body: 'Change Notification failed' }),
    business: lastBusiness,
    attemptLabel: attempts[attempts.length - 1] || 'configured payload',
    attempts,
  };
};
