import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';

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
  const rows = (Array.isArray(parsed) ? parsed : [parsed]).filter(
    (row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object' && !Array.isArray(row),
  );
  const failure = rows.find(row => String(row.STATUS || '').toUpperCase() === 'FALSE' || (String(row.NUMBER || '') !== '' && String(row.NUMBER) !== '200'));
  const success = rows.find(row => String(row.STATUS || '').toUpperCase() === 'TRUE' || String(row.NUMBER || '') === '200');
  const selected = failure || success || rows[0] || {};
  const message = String(selected.MESSAGE || selected.MSGTXT || (typeof parsed === 'string' ? parsed : '')).replace(/^"|"$/g, '').trim();

  return {
    message,
    number: String(selected.NUMBER || '').trim(),
    status: String(selected.STATUS || '').trim(),
    failed: Boolean(failure) || (!success && /data is not available|no data found|not available|error|failed/i.test(message)),
    success: Boolean(success) && !failure,
    rows,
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

const clonePayload = <T,>(payload: T): T => JSON.parse(JSON.stringify(payload ?? {}));
const asRecord = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
export const currentChangeNotificationUser = () => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireChangeNotificationUser = () => {
  const user = currentChangeNotificationUser();
  if (!user) throw new Error('Sign in with your SAP account before changing a Notification.');
  return user;
};
const withChangeNotificationUser = (header: Record<string, unknown>, user: string): Record<string, unknown> => ({
  ...Object.fromEntries(Object.entries(header).filter(([key]) => key === 'ZUSER_ID' || key.toUpperCase() !== 'ZUSER_ID')),
  ZUSER_ID: user,
});
const DATE_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN', 'ENDMLFNDATE', 'DATAN']);
const TIME_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'STRMLFNTIME', 'ENDMLFNTIME', 'AUZTV']);
const formatLeaf = (key: string, value: unknown) => {
  const normalized = key.toUpperCase();
  if (DATE_KEYS.has(normalized)) return String(value ?? '').trim().replace(/[^0-9]/g, '').slice(0, 8);
  if (TIME_KEYS.has(normalized)) return String(value ?? '').trim().replace(/[^0-9]/g, '').padEnd(6, '0').slice(0, 6);
  if (normalized === 'INSPK') return String(value ?? '').trim().slice(0, 12);
  return typeof value === 'string' ? value.trim() : value;
};
const normalizeSapKey = (key: string) => key.replace(/[_\s]/g, '').toLowerCase();
const matchingKey = (target: Record<string, unknown>, incomingKey: string) =>
  Object.keys(target).find(key => key.toLowerCase() === incomingKey.toLowerCase())
  || Object.keys(target).find(key => normalizeSapKey(key) === normalizeSapKey(incomingKey));

/**
 * Sets screen-owned values so they are the only spelling of their field: other
 * case/underscore variants are removed first, otherwise a blank variant placed
 * later in key order would overwrite the screen value during template matching.
 */
export const withScreenValues = (base: Record<string, unknown>, screen: Record<string, unknown>) => {
  const out = { ...base };
  Object.keys(screen).forEach(key => Object.keys(out).forEach(k => { if (normalizeSapKey(k) === normalizeSapKey(key)) delete out[k]; }));
  return { ...out, ...screen };
};

/** These screen-owned row fields must survive older templates and final transport overlays. */
export const withNotificationMappedRowValues = (base: Record<string, unknown>, screen: Record<string, unknown>, section: string) => {
  const fields = section.toUpperCase() === 'ITEMS' ? ['FETXT'] : section.toUpperCase() === 'TASK' ? ['ITEM_SORT_NO', 'TASK_SORT_NO'] : [];
  const edits: Record<string, unknown> = {};
  fields.forEach(field => {
    const sourceKey = Object.prototype.hasOwnProperty.call(screen, field) ? field : matchingKey(screen, field);
    if (!sourceKey) return;
    const value = screen[sourceKey];
    if (value !== null && typeof value === 'object') return;
    edits[matchingKey(base, field) || field] = value ?? '';
  });
  return withScreenValues(base, edits);
};

const comparableSapValue = (value: unknown) => String(value ?? '').trim().replace(/[^0-9a-zA-Z]/g, '').toUpperCase();

/**
 * SAP display responses can contain internal values that the Change endpoint
 * deliberately omits. Keep a configured blank unless the user changed the
 * corresponding screen value after the live row was loaded.
 */
export const preserveConfiguredBlankNotificationFields = (
  configured: Record<string, unknown>,
  live: Record<string, unknown>,
  edits: Record<string, unknown>,
): Record<string, unknown> => Object.fromEntries(Object.entries(edits).map(([incomingKey, editValue]) => {
  const configuredKey = matchingKey(configured, incomingKey);
  const liveKey = matchingKey(live, incomingKey);
  if (!configuredKey || !liveKey || Array.isArray(editValue) || (editValue && typeof editValue === 'object')) {
    return [incomingKey, editValue];
  }

  const configuredValue = configured[configuredKey];
  const liveValue = live[liveKey];
  const configuredIsBlank = typeof configuredValue === 'string' && configuredValue.trim() === '';
  const screenStillMatchesLive = comparableSapValue(editValue) === comparableSapValue(liveValue);
  return [incomingKey, configuredIsBlank && screenStillMatchesLive ? configuredValue : editValue];
}));

const overlayConfigured = (template: unknown, edits: unknown, key = ''): unknown => {
  if (Array.isArray(template)) {
    // Never fall back to configured sample rows.
    if (!Array.isArray(edits)) return [];
    const rowTemplate = template[0] ?? {};
    return edits.map(row => withNotificationMappedRowValues(asRecord(overlayConfigured(rowTemplate, row)), asRecord(row), key));
  }
  if (template && typeof template === 'object') {
    const result = clonePayload(asRecord(template));
    Object.entries(asRecord(edits)).forEach(([incomingKey, value]) => {
      const configuredKey = matchingKey(result, incomingKey);
      if (configuredKey) result[configuredKey] = overlayConfigured(result[configuredKey], value, configuredKey);
    });
    return result;
  }
  return formatLeaf(key, edits === undefined ? template : edits);
};

/**
 * Overlays edit values on the active PUT template without adding or dropping keys.
 */
export const buildChangeNotificationPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  payload: unknown,
) => {
  const template = asRecord(buildRequestBody(config));
  const configuredRootKey = String(config.bodyRootKey || '').trim();
  const changeKey = configuredRootKey || Object.keys(template).find(key => key.toLowerCase() === 'change') || 'CHANGE';
  const configured = asRecord(template[changeKey]);
  const incomingRoot = asRecord(payload);
  const incomingKey = Object.keys(incomingRoot).find(key => key.toLowerCase() === changeKey.toLowerCase());
  const incoming = incomingKey ? incomingRoot[incomingKey] : payload;
  const merged = asRecord(overlayConfigured(configured, incoming));
  // Include incoming fields the configured template predates (e.g. newly added
  // API request fields), keeping the incoming casing and leaf formatting.
  Object.entries(asRecord(incoming)).forEach(([incomingFieldKey, value]) => {
    if (matchingKey(merged, incomingFieldKey)) return;
    if (value && typeof value === 'object') return; // arrays/objects keep template behavior
    merged[incomingFieldKey] = formatLeaf(incomingFieldKey, value);
  });
  return { [changeKey]: withChangeNotificationUser(merged, currentChangeNotificationUser()) };
};

/** Keeps configured keys, casing and row shape but drops sample leaf values. */
export const blankChangeTemplateShape = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.length ? [blankChangeTemplateShape(value[0])] : [];
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, blankChangeTemplateShape(v)]));
  return typeof value === 'string' ? '' : value;
};

/** Live SAP values for scalar keys whose configuration held only a sample value. */
export const liveValuesForSampleFields = (configured: Record<string, unknown>, live: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(configured).flatMap(([key, value]) => {
    if (value === null || typeof value === 'object' || String(value).trim() === '') return [];
    const liveKey = matchingKey(live, key);
    const liveValue = liveKey ? live[liveKey] : undefined;
    return [[key, liveValue === null || typeof liveValue === 'object' || liveValue === undefined ? '' : liveValue]];
  }));

/** Compatibility normalizer for API Settings; preserves the supplied contract. */
export const normalizeChangeNotificationPayload = (payload: unknown) => clonePayload(payload ?? {});

const buildChangeAttempts = (config: SapApiConfig, payload: unknown) => {
  const variants = [{ label: 'configured CHANGE payload', body: buildChangeNotificationPayload(config, payload) }];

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
  requireChangeNotificationUser();

  try {
    const csrfResult = await callSapViaProxy({ ...writeConfig, method: 'GET', bodyTemplate: '' });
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

  for (const attempt of buildChangeAttempts(writeConfig, payload)) {
    // The session can change while the CSRF handshake is in flight.
    const user = requireChangeNotificationUser();
    const rootKey = Object.keys(attempt.body)[0];
    attempt.body[rootKey] = withChangeNotificationUser(asRecord(attempt.body[rootKey]), user);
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

/** Required Change Notification contract (keys and row shapes). */
export const CHANGE_NOTIFICATION_STRUCTURE = {
  header: ['QMNUM', 'EQUNR', 'QMTXT', 'PRIOK', 'MSAUS', 'STRMN', 'DESSTTIME', 'LTRMN', 'DESENDTM', 'AUSVN',
    'ENDMLFNDATE', 'AUZTV', 'ENDMLFNTIME', 'LONG_TEXT', 'REVISION', 'MALFUNCTION_TPLNR', 'MALFUNCTION_EQUIPMENT',
    'EFFECT', 'USER_RESPONSIBLE', 'BUKRS', 'qmnam', 'inspk', 'datan'],
  ITEMS: ['QLFDPOS', 'DAMAGE_ITEM_SORT', 'OTGRP', 'OTEIL', 'FEGRP', 'FECOD', 'FETXT'],
  TASK: ['ITEM_SORT_NO', 'TASK_SORT_NO', 'TASK_CODEGRP', 'TASK_CODE'],
  CAUSE: ['ITEM_SORT_NO', 'CAUSE_SORT_NO', 'CAUSE_CODEGRP', 'CAUSE_CODE'],
  ACTIVITY: ['ITEM_SORT_NO', 'ACT_SORT_NO', 'ACT_CODEGRP', 'ACT_CODE', 'ACT_CODE_TEXT'],
} as const;

const pickValue = (source: Record<string, unknown>, key: string) => {
  const found = matchingKey(source, key);
  const value = found ? source[found] : undefined;
  return value === null || value === undefined || typeof value === 'object' ? '' : value;
};
const damageItemSort = (own: unknown, qlfdpos: unknown, index: number) => {
  const v = String(own ?? '').trim() || String(qlfdpos ?? '').trim() || String(index + 1);
  return /^\d+$/.test(v) ? String(Number(v)) : v;
};
const pad4 = (value: unknown) => { const v = String(value ?? '').trim(); return /^\d+$/.test(v) ? v.padStart(4, '0') : v; };

/** Only explicit scalar description keys in the Change item template authorize writes. */
export const configuredChangeItemDescriptionKey = (configuredChange: Record<string, unknown>, descriptionKey = 'ITEM_CODE_TEXT') => {
  const items = configuredChange[matchingKey(configuredChange, 'ITEMS') || 'ITEMS'];
  const row = asRecord(Array.isArray(items) ? items[0] : undefined);
  const key = matchingKey(row, descriptionKey);
  return key && (row[key] === null || typeof row[key] !== 'object') ? key : undefined;
};

/** Projects onto the required Change structure plus the explicitly configured description key. */
export const shapeChangeNotificationPayload = (built: unknown, configuredChange: Record<string, unknown> = {}, descriptionKey = 'ITEM_CODE_TEXT') => {
  const root = asRecord(built);
  const rootKey = Object.keys(root).find(k => k.toLowerCase() === 'change') || 'CHANGE';
  const src = asRecord(root[rootKey]);
  const S = CHANGE_NOTIFICATION_STRUCTURE;
  const out: Record<string, unknown> = {};
  const SCREEN_KEYS = new Set(['qmnam', 'inspk', 'datan']);
  // Several keys may differ only by case (blanked template copy + screen value): the last non-blank wins.
  const pickLatest = (key: string) => {
    let value: unknown = '';
    Object.keys(src).forEach(k => {
      if (k.toLowerCase() !== key.toLowerCase()) return;
      const v = src[k];
      if (v !== null && v !== undefined && typeof v !== 'object' && String(v).trim() !== '') value = v;
    });
    return value;
  };
  S.header.forEach(key => {
    if (SCREEN_KEYS.has(key)) {
      // inspk/datan: the screen value (lowercase key) is authoritative, blank included.
      const exact = key !== 'qmnam' && Object.prototype.hasOwnProperty.call(src, key) && (src[key] === null || typeof src[key] !== 'object');
      out[matchingKey(configuredChange, key) || key] = formatLeaf(key, exact ? (src[key] ?? '') : pickLatest(key));
    }
    else out[key] = formatLeaf(key, pickValue(src, key));
  });
  out.QMNUM = String(out.QMNUM ?? '').replace(/\D/g, '') ? String(out.QMNUM).padStart(12, '0') : out.QMNUM;
  const userKey = Object.keys(src).find(key => key.toUpperCase() === 'ZUSER_ID');
  if (userKey) out.ZUSER_ID = pickValue(src, userKey);
  Object.entries(configuredChange).forEach(([key, value]) => {
    if (value && typeof value === 'object') return;
    if (matchingKey(out, key)) return;
    out[key] = formatLeaf(key, pickValue(src, key));
  });
  const rows = (key: string) => (Array.isArray(src[matchingKey(src, key) || key]) ? src[matchingKey(src, key) || key] as unknown[] : []).map(asRecord);
  const configuredDescriptionKey = configuredChangeItemDescriptionKey(configuredChange, descriptionKey);
  out.ITEMS = rows('ITEMS').map((r, i) => ({ QLFDPOS: pad4(pickValue(r, 'QLFDPOS')), DAMAGE_ITEM_SORT: damageItemSort(pickValue(r, 'DAMAGE_ITEM_SORT'), pickValue(r, 'QLFDPOS'), i), OTGRP: pickValue(r, 'OTGRP'), OTEIL: pickValue(r, 'OTEIL'), FEGRP: pickValue(r, 'FEGRP'), FECOD: pickValue(r, 'FECOD'), FETXT: pickValue(r, 'FETXT'), ...(configuredDescriptionKey ? { [configuredDescriptionKey]: pickValue(r, configuredDescriptionKey) } : {}) }));
  out.TASK = rows('TASK').map(r => ({ ITEM_SORT_NO: pad4(pickValue(r, 'ITEM_SORT_NO') || pickValue(r, 'QLFDPOS')), TASK_SORT_NO: pad4(pickValue(r, 'TASK_SORT_NO')), TASK_CODEGRP: pickValue(r, 'TASK_CODEGRP'), TASK_CODE: pickValue(r, 'TASK_CODE') }));
  out.CAUSE = rows('CAUSE').map((r, i) => ({ ITEM_SORT_NO: pad4(pickValue(r, 'ITEM_SORT_NO')), CAUSE_SORT_NO: pad4(pickValue(r, 'CAUSE_SORT_NO') || i + 1), CAUSE_CODEGRP: pickValue(r, 'CAUSE_CODEGRP'), CAUSE_CODE: pickValue(r, 'CAUSE_CODE') }));
  out.ACTIVITY = rows('ACTIVITY').map(r => {
    const own = pickValue(r, 'ACT_SORT_NO');
    // Older screen rows stored the activity's own serial in ITEM_SORT_NO.
    return own
      ? { ITEM_SORT_NO: pad4(pickValue(r, 'ITEM_SORT_NO')), ACT_SORT_NO: pad4(own), ACT_CODEGRP: pickValue(r, 'ACT_CODEGRP'), ACT_CODE: pickValue(r, 'ACT_CODE'), ACT_CODE_TEXT: pickValue(r, 'ACT_CODE_TEXT') }
      : { ITEM_SORT_NO: pad4(pickValue(r, 'QLFDPOS')), ACT_SORT_NO: pad4(pickValue(r, 'ITEM_SORT_NO')), ACT_CODEGRP: pickValue(r, 'ACT_CODEGRP'), ACT_CODE: pickValue(r, 'ACT_CODE'), ACT_CODE_TEXT: pickValue(r, 'ACT_CODE_TEXT') };
  });
  return { [rootKey]: out };
};
